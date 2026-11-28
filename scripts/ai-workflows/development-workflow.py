"""Reusable Antigravity Dynamic Workflow for ADM Family Visit (familykep).

Implements Full Automatic, Iterative Development (up to 5 review/fix cycles)
across 8 phases using official Antigravity primitives:
  phase, log, agent, parallel, args, WORKSPACES.
"""

import json
import subprocess
from pathlib import Path


def _repo_root() -> Path:
    if WORKSPACES:
        return Path(WORKSPACES[0])
    return Path.cwd()


def _run_git(repo: Path, git_args: list[str], max_chars: int = 18000) -> str:
    try:
        proc = subprocess.run(
            ["git", *git_args],
            cwd=str(repo),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
        output = (proc.stdout or "") + (f"\n[stderr]\n{proc.stderr}" if proc.stderr else "")
        if len(output) > max_chars:
            return output[:max_chars] + f"\n... [truncated {len(output) - max_chars} chars]"
        return output.strip()
    except Exception as exc:
        return f"[git error: {exc}]"


def _git_snapshot(repo: Path) -> str:
    status = _run_git(repo, ["status", "--short"], max_chars=4000)
    diff_stat = _run_git(repo, ["diff", "--stat"], max_chars=4000)
    diff_patch = _run_git(
        repo,
        [
            "diff",
            "--",
            ".",
            ":(exclude)*package-lock.json",
            ":(exclude)graphify-out/*",
            ":(exclude)*.env",
        ],
        max_chars=16000,
    )
    return (
        f"### git status --short\n{status or '(clean)'}\n\n"
        f"### git diff --stat\n{diff_stat or '(no unstaged diff)'}\n\n"
        f"### git diff (filtered, bounded)\n{diff_patch or '(empty diff)'}"
    )


def _format_findings(label: str, review_result: dict) -> list[dict]:
    items = []
    for f in review_result.get("findings", []):
        items.append({"source": label, **f})
    return items


def _blocking_findings(findings: list[dict]) -> list[dict]:
    return [
        f
        for f in findings
        if str(f.get("severity", "")).strip().lower() in ("critical", "high")
    ]


ANALYSIS_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "acceptance_criteria": {"type": "array", "items": {"type": "string"}},
        "constraints": {"type": "array", "items": {"type": "string"}},
        "out_of_scope": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["summary", "acceptance_criteria", "constraints", "out_of_scope"],
}

PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "steps": {"type": "array", "items": {"type": "string"}},
        "target_files": {"type": "array", "items": {"type": "string"}},
        "verification_commands": {"type": "array", "items": {"type": "string"}},
        "risks": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["steps", "target_files", "verification_commands", "risks"],
}

DEV_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["COMPLETED", "BLOCKED"]},
        "files_changed": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
        "tests_run": {"type": "array", "items": {"type": "string"}},
        "blockers": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["status", "files_changed", "summary", "tests_run", "blockers"],
}

FINDING_ITEM_SCHEMA = {
    "type": "object",
    "properties": {
        "severity": {"type": "string", "enum": ["Critical", "High", "Medium", "Low"]},
        "file": {"type": "string"},
        "location": {"type": "string"},
        "reason": {"type": "string"},
        "impact": {"type": "string"},
        "recommendation": {"type": "string"},
    },
    "required": ["severity", "file", "location", "reason", "impact", "recommendation"],
}

REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "decision": {"type": "string", "enum": ["APPROVED", "CHANGES_REQUESTED"]},
        "findings": {"type": "array", "items": FINDING_ITEM_SCHEMA},
        "summary": {"type": "string"},
    },
    "required": ["decision", "findings", "summary"],
}

QA_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["PASSED", "FAILED"]},
        "commands_run": {"type": "array", "items": {"type": "string"}},
        "acceptance_checks": {"type": "array", "items": {"type": "string"}},
        "failures": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "test": {"type": "string"},
                    "reproduction_steps": {"type": "string"},
                    "actual": {"type": "string"},
                    "expected": {"type": "string"},
                },
                "required": ["test", "reproduction_steps", "actual", "expected"],
            },
        },
        "summary": {"type": "string"},
    },
    "required": ["status", "commands_run", "acceptance_checks", "failures", "summary"],
}

FINAL_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["PASSED", "NOT PASSED"]},
        "acceptance_summary": {"type": "array", "items": {"type": "string"}},
        "unresolved_issues": {"type": "array", "items": {"type": "string"}},
        "unrelated_changes_detected": {"type": "boolean"},
        "final_report": {"type": "string"},
    },
    "required": [
        "status",
        "acceptance_summary",
        "unresolved_issues",
        "unrelated_changes_detected",
        "final_report",
    ],
}


# ---------------------------------------------------------------------------
# Entry execution (top-level await supported by Antigravity run_workflow)
# ---------------------------------------------------------------------------

repo_root = _repo_root()
task = str((args or {}).get("task", "")).strip()
extra_context = str((args or {}).get("context", "")).strip()
max_cycles = max(1, min(int((args or {}).get("max_cycles", 5)), 5))

if not task:
    raise ValueError(
        'Missing required workflow argument "task". Provide Args={"task": "..."}.'
    )

# ===========================================================================
# PHASE 1: Requirement Analysis
# ===========================================================================
phase("Phase 1: Requirement Analysis")
log(f"Starting development workflow in: {repo_root}")
log(f"Task: {task}")

analysis = await agent(
    f"""You are the Orchestrator analyzing a development task for ADM Family Visit.

Task:
{task}

Additional context:
{extra_context or 'None'}

Read AGENTS.md, .agents/rules/architecture.md, and ADM_Family_Visit_PRD_Antigravity_v2.md (relevant sections only) if needed.
Produce clear, testable acceptance criteria, technical/PRD constraints, and explicit out-of-scope boundaries.""",
    schema=ANALYSIS_SCHEMA,
    role="Orchestrator - Requirement Analysis",
    type_name="self",
    workspace="inherit",
)
log("Acceptance criteria defined:", len(analysis["acceptance_criteria"]))

# ===========================================================================
# PHASE 2: Planning
# ===========================================================================
phase("Phase 2: Planning")

plan = await agent(
    f"""You are the Orchestrator creating an implementation plan.

Task:
{task}

Requirement Analysis:
{json.dumps(analysis, indent=2)}

Inspect only the minimal files needed to name exact target files, ordered steps, verification commands (using Node 24.15.0 on Windows PowerShell), and technical risks.
Follow AGENTS.md and all files in .agents/rules/.""",
    schema=PLAN_SCHEMA,
    role="Orchestrator - Planning",
    type_name="self",
    workspace="inherit",
)
log("Planned target files:", ", ".join(plan["target_files"]))

# ===========================================================================
# PHASE 3: Development
# ===========================================================================
phase("Phase 3: Development")

developer = agent(
    "You are the sole Developer implementing changes for this workflow. Follow AGENTS.md and all .agents/rules/*.md.",
    role="Developer",
    type_name="developer",
    workspace="inherit",
)

dev_result = await developer(
    f"""Implement the following approved plan cleanly without changing scope or editing unrelated files.

Task:
{task}

Acceptance Criteria:
{json.dumps(analysis["acceptance_criteria"], indent=2)}

Implementation Plan:
{json.dumps(plan, indent=2)}

Run all relevant build, lint, and unit tests after your changes (prepend Node 24.15.0 to PATH on Windows).""",
    schema=DEV_SCHEMA,
)
log("Initial development status:", dev_result["status"])

# ===========================================================================
# PHASE 4 & PHASE 5: Independent Review + Iterative Fix (Max 5 Cycles)
# ===========================================================================
code_reviewer = agent(
    "You are the independent read-only Code Reviewer. Keep tracking findings across cycles until verified resolved.",
    role="Code Reviewer",
    type_name="code-reviewer",
    workspace="inherit",
)

security_auditor = agent(
    "You are the independent read-only Security Auditor. Keep tracking security findings across cycles until verified resolved.",
    role="Security Auditor",
    type_name="security-auditor",
    workspace="inherit",
)

last_code_review = {"decision": "CHANGES_REQUESTED", "findings": [], "summary": ""}
last_security_audit = {"decision": "CHANGES_REQUESTED", "findings": [], "summary": ""}
all_findings: list[dict] = []
blocking: list[dict] = []

for cycle in range(1, max_cycles + 1):
    phase(f"Phase 4: Independent Review (Cycle {cycle}/{max_cycles})")
    snapshot = _git_snapshot(repo_root)

    review_prompt = f"""Review Cycle {cycle}/{max_cycles}.
Inspect the workspace changes below and read the modified files directly using read_file.

Task:
{task}

Planned Target Files:
{json.dumps(plan["target_files"])}

Developer Summary:
{dev_result["summary"]}

{snapshot}

Verify previous findings (if this is cycle > 1) and report all remaining or newly introduced Critical, High, Medium, or Low findings with file, location, reason, impact, and recommendation."""

    security_prompt = f"""Security Audit Cycle {cycle}/{max_cycles}.
Audit authentication, RBAC/scope isolation, input validation, injection, sensitive data exposure, secrets handling, and dependencies for the workspace changes below.

Task:
{task}

Developer Files Changed:
{json.dumps(dev_result["files_changed"])}

{snapshot}

Verify previous security findings (if this is cycle > 1) and report all remaining or newly introduced findings with file, location, reason, impact, and recommendation."""

    last_code_review, last_security_audit = await parallel(
        [review_prompt, security_prompt],
        lambda item: (
            code_reviewer(item, REVIEW_SCHEMA)
            if item.startswith("Review Cycle")
            else security_auditor(item, REVIEW_SCHEMA)
        ),
    )

    all_findings = _format_findings("code-reviewer", last_code_review) + _format_findings(
        "security-auditor", last_security_audit
    )
    blocking = _blocking_findings(all_findings)
    needs_fix = (
        len(blocking) > 0
        or last_code_review["decision"] != "APPROVED"
        or last_security_audit["decision"] != "APPROVED"
    )

    log(
        f"Cycle {cycle} decisions -> code-reviewer={last_code_review['decision']} "
        f"({len(last_code_review['findings'])} findings), "
        f"security-auditor={last_security_audit['decision']} "
        f"({len(last_security_audit['findings'])} findings), "
        f"blocking(Critical/High)={len(blocking)}"
    )

    if not needs_fix:
        log("Review & Security gates satisfied.")
        break

    if cycle == max_cycles:
        log("Reached maximum 5 review/fix cycles with remaining findings.")
        break

    phase(f"Phase 5: Iterative Fix (Cycle {cycle}/{max_cycles})")
    dev_result = await developer(
        f"""Review & Security Fix Cycle {cycle}/{max_cycles}.
Address every Critical, High, and valid actionable finding listed below without breaking existing functionality or adding unrelated edits.
Re-run the relevant build, lint, and tests after fixing.

Consolidated Findings:
{json.dumps(all_findings, indent=2)}""",
        schema=DEV_SCHEMA,
    )
    log("Developer fix summary:", dev_result["summary"])

# ===========================================================================
# PHASE 6: QA Verification (with fix & retest loop if needed)
# ===========================================================================
phase("Phase 6: QA Verification")

qa = agent(
    "You are the independent QA Engineer (read-only toward source code). Run real verification commands and check acceptance criteria.",
    role="QA Engineer",
    type_name="qa-engineer",
    workspace="inherit",
)

qa_result = None
max_qa_attempts = 2
code_changed_during_qa = False

for qa_attempt in range(1, max_qa_attempts + 1):
    qa_result = await qa(
        f"""QA Run {qa_attempt}/{max_qa_attempts}.
Verify all acceptance criteria, planned verification commands, and regression suites for:

Task:
{task}

Acceptance Criteria:
{json.dumps(analysis["acceptance_criteria"], indent=2)}

Verification Commands from Plan:
{json.dumps(plan["verification_commands"], indent=2)}

Files Changed by Developer:
{json.dumps(dev_result["files_changed"], indent=2)}

Report exact commands run, observed results, and full reproduction steps for any failure.""",
        schema=QA_SCHEMA,
    )
    log(f"QA attempt {qa_attempt} status:", qa_result["status"])

    if qa_result["status"] == "PASSED" or qa_attempt == max_qa_attempts:
        break

    code_changed_during_qa = True
    dev_result = await developer(
        f"""QA reported test/verification failures (attempt {qa_attempt}).
Fix the failures below cleanly without relaxing assertions or skipping tests, then report changed files.

QA Failures:
{json.dumps(qa_result["failures"], indent=2)}""",
        schema=DEV_SCHEMA,
    )

# If Developer edited files during QA failure recovery, re-verify with reviewers
if code_changed_during_qa:
    phase("Phase 6b: Post-QA Review Re-Verification")
    snapshot_post_qa = _git_snapshot(repo_root)
    last_code_review, last_security_audit = await parallel(
        [
            f"Re-verify changes made during QA fix:\n{snapshot_post_qa}",
            f"Re-audit security for changes made during QA fix:\n{snapshot_post_qa}",
        ],
        lambda item: (
            code_reviewer(item, REVIEW_SCHEMA)
            if item.startswith("Re-verify")
            else security_auditor(item, REVIEW_SCHEMA)
        ),
    )
    all_findings = _format_findings("code-reviewer", last_code_review) + _format_findings(
        "security-auditor", last_security_audit
    )
    blocking = _blocking_findings(all_findings)

# ===========================================================================
# PHASE 7: Final Verification
# ===========================================================================
phase("Phase 7: Final Verification")
final_snapshot = _git_snapshot(repo_root)

final_verification = await agent(
    f"""Perform Final Verification for the completed workflow. Do NOT alter files.

Task:
{task}

Acceptance Criteria:
{json.dumps(analysis["acceptance_criteria"], indent=2)}

Planned Target Files:
{json.dumps(plan["target_files"], indent=2)}

Code Reviewer Summary & Remaining Findings:
{json.dumps(last_code_review, indent=2)}

Security Auditor Summary & Remaining Findings:
{json.dumps(last_security_audit, indent=2)}

QA Result:
{json.dumps(qa_result, indent=2)}

Final Git Snapshot:
{final_snapshot}

Verify:
1. All acceptance criteria are satisfied.
2. Zero Critical/High review or security findings remain.
3. QA PASSED on latest edits.
4. No unrelated changes exist in git status/diff.
Report honestly; never hide unresolved issues.""",
    schema=FINAL_SCHEMA,
    role="Orchestrator - Final Verification",
    type_name="self",
    workspace="inherit",
)

# Deterministic safety gate in Python: enforce strict completion rules
if (
    len(blocking) > 0
    or last_code_review["decision"] != "APPROVED"
    or last_security_audit["decision"] != "APPROVED"
    or (qa_result or {}).get("status") != "PASSED"
    or final_verification.get("unrelated_changes_detected") is True
):
    final_verification["status"] = "NOT PASSED"

# ===========================================================================
# PHASE 8: Final Report
# ===========================================================================
phase("Phase 8: Final Report")

del developer
del code_reviewer
del security_auditor
del qa

log(f"FINAL WORKFLOW STATUS: {final_verification['status']}")
if final_verification.get("unresolved_issues"):
    log("Unresolved issues:", json.dumps(final_verification["unresolved_issues"]))

print(
    json.dumps(
        {
            "status": final_verification["status"],
            "acceptance_summary": final_verification["acceptance_summary"],
            "review_decision": last_code_review["decision"],
            "security_decision": last_security_audit["decision"],
            "qa_status": (qa_result or {}).get("status"),
            "blocking_findings_count": len(blocking),
            "unresolved_issues": final_verification["unresolved_issues"],
            "final_report": final_verification["final_report"],
        },
        indent=2,
    )
)
