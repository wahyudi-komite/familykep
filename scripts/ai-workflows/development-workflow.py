"""Performance-optimized Antigravity Dynamic Workflow for ADM Family Visit.

Uses official Antigravity run_workflow primitives:
  phase, log, agent, parallel, args, WORKSPACES.

Supports adaptive task routing (SIMPLE / MEDIUM / COMPLEX), security-gated
auditing, parallel QA test-plan preparation on complex tasks, scoped diff &
test selection, bounded review/fix cycles, and execution telemetry.
"""

import json
import re
import subprocess
import time
from pathlib import Path

MODEL_ASSIGNMENTS = {
    "orchestrator": "pro",
    "developer": "inherit",
    "code_reviewer": "flash",
    "qa_engineer": "flash",
    "security_auditor": "pro",
}

SECURITY_KEYWORDS = (
    "auth",
    "login",
    "jwt",
    "token",
    "refresh",
    "pin",
    "password",
    "bcrypt",
    "rbac",
    "role",
    "scope",
    "permission",
    "guard",
    "interceptor",
    "throttle",
    "rate limit",
    "lockout",
    "brute-force",
    "secret",
    "credential",
    "cors",
    "csp",
    "security header",
    "x-powered-by",
    "hsts",
    "upload",
    "injection",
    "sql",
    "xss",
    "audit",
)

COMPLEX_KEYWORDS = (
    "migration",
    "schema",
    "multi-module",
    "cross-cutting",
    "architecture",
    "refactor",
    "end-to-end",
    "integration",
    "hardening",
    "prd",
    "database",
)

MEDIUM_KEYWORDS = (
    "crud",
    "endpoint",
    "controller",
    "service",
    "feature",
    "filter",
    "search",
    "form",
    "page",
    "api",
    "connect",
)

SIMPLE_KEYWORDS = (
    "css",
    "style",
    "spacing",
    "padding",
    "margin",
    "color",
    "copy",
    "label",
    "text",
    "typo",
    "icon",
    "button",
    "tooltip",
    "tweak",
)

SECURITY_PATH_PATTERNS = (
    "auth/",
    "guards/",
    "interceptors/",
    "admin-scopes/",
    "scope-ownership",
    "security",
    "main.ts",
    "media/",
    "storage/",
    "participants/",
    "database/migrations/",
)


def _has_keyword(text: str, keywords: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(kw)}\b", text) for kw in keywords)


def select_test_scope(text: str) -> list[str]:
    lowered = text.lower()
    scopes: list[str] = []
    if _has_keyword(lowered, ("css", "style", "tailwind", "spacing", "padding", "color", "ui")):
        scopes.append("CSS_BUILD")
    if _has_keyword(
        lowered,
        ("component", "angular", "frontend", "page", "form", "button", "routing"),
    ):
        scopes.append("FRONTEND_UNIT_BUILD")
    if _has_keyword(
        lowered,
        ("api", "endpoint", "controller", "service", "crud", "backend", "dto"),
    ):
        scopes.append("BACKEND_API_LINT_UNIT")
    if _has_keyword(lowered, ("migration", "entity", "database", "mysql", "schema")):
        scopes.append("DB_MIGRATION")
    if _has_keyword(lowered, SECURITY_KEYWORDS):
        scopes.append("AUTH_SECURITY_E2E")
    if not scopes:
        scopes.append("TARGETED_BUILD_TEST")
    return scopes


def detect_security_sensitive_files(files: list[str]) -> bool:
    for path in files:
        norm = path.replace("\\", "/").lower()
        if any(pat in norm for pat in SECURITY_PATH_PATTERNS):
            return True
    return False


def classify_task(
    task: str,
    context: str = "",
    complexity_override: str = "auto",
    security_override: str | bool = "auto",
    max_cycles_override: int | None = None,
) -> dict:
    """Classify a task into SIMPLE, MEDIUM, or COMPLEX with minimal agent routing."""
    combined = f"{task}\n{context}".lower()
    raw_security = (
        security_override
        if isinstance(security_override, bool)
        else str(security_override).strip().lower()
    )
    if isinstance(raw_security, bool):
        security_sensitive = raw_security
    elif raw_security in ("true", "yes", "1"):
        security_sensitive = True
    elif raw_security in ("false", "no", "0"):
        security_sensitive = False
    else:
        security_sensitive = _has_keyword(combined, SECURITY_KEYWORDS)

    override = str(complexity_override or "auto").strip().upper()
    if override in ("SIMPLE", "MEDIUM", "COMPLEX"):
        complexity = override
    else:
        has_complex = security_sensitive or _has_keyword(combined, COMPLEX_KEYWORDS)
        has_medium = _has_keyword(combined, MEDIUM_KEYWORDS)
        has_simple = _has_keyword(combined, SIMPLE_KEYWORDS)
        multi_area = "backend" in combined and "frontend" in combined
        if has_complex or multi_area:
            complexity = "COMPLEX"
        elif has_medium:
            complexity = "MEDIUM"
        elif has_simple:
            complexity = "SIMPLE"
        else:
            complexity = "MEDIUM"

    default_cycles = {"SIMPLE": 0, "MEDIUM": 1, "COMPLEX": 2}[complexity]
    if max_cycles_override is not None:
        max_cycles = max(0, min(int(max_cycles_override), 5))
    else:
        max_cycles = default_cycles

    test_scope = select_test_scope(combined)

    if complexity == "SIMPLE":
        expected_agents = ["developer"]
        stages = ["Phase 3: Developer (Implement + Scoped Checks)", "Phase 8: Final Report"]
        parallel_stages: list[str] = []
    elif complexity == "MEDIUM":
        expected_agents = ["research(planner)", "developer", "code-reviewer", "qa-engineer"]
        if security_sensitive:
            expected_agents.append("security-auditor")
        stages = [
            "Phase 1: Combined Planning",
            "Phase 3: Developer",
            "Phase 4/5: Code Review & Bounded Fix",
            "Phase 6: Scoped QA Verification",
            "Phase 8: Final Report",
        ]
        parallel_stages = (
            ["code-reviewer + security-auditor"] if security_sensitive else []
        )
    else:
        expected_agents = ["research(planner)", "developer", "qa-engineer", "code-reviewer"]
        if security_sensitive:
            expected_agents.append("security-auditor")
        stages = [
            "Phase 1: Combined Planning",
            "Phase 3: Parallel Developer + QA Test-Plan Prep",
            "Phase 4/5: Parallel Review & Bounded Fix",
            "Phase 6: Scoped QA Execution",
            "Phase 7/8: Final Gate & Report",
        ]
        parallel_stages = ["developer + qa-engineer(plan)"]
        if security_sensitive:
            parallel_stages.append("code-reviewer + security-auditor")

    return {
        "complexity": complexity,
        "security_sensitive": security_sensitive,
        "max_cycles": max_cycles,
        "test_scope": test_scope,
        "expected_agents": expected_agents,
        "stages": stages,
        "parallel_stages": parallel_stages,
        "model_assignments": MODEL_ASSIGNMENTS,
    }


def _repo_root() -> Path:
    if WORKSPACES:
        return Path(WORKSPACES[0])
    return Path.cwd()


def _run_git(repo: Path, git_args: list[str], max_chars: int = 14000) -> str:
    try:
        proc = subprocess.run(
            ["git", *git_args],
            cwd=str(repo),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=25,
        )
        output = (proc.stdout or "") + (f"\n[stderr]\n{proc.stderr}" if proc.stderr else "")
        if len(output) > max_chars:
            return output[:max_chars] + f"\n... [truncated {len(output) - max_chars} chars]"
        return output.strip()
    except Exception as exc:
        return f"[git error: {exc}]"


def _changed_files(repo: Path) -> list[str]:
    out = _run_git(repo, ["diff", "--name-only"], max_chars=6000)
    untracked = _run_git(
        repo, ["ls-files", "--others", "--exclude-standard"], max_chars=4000
    )
    combined = [line.strip() for line in (out + "\n" + untracked).splitlines() if line.strip()]
    return sorted(set(combined))


def _git_snapshot(repo: Path, focus_files: list[str] | None = None) -> str:
    status = _run_git(repo, ["status", "--short"], max_chars=3000)
    diff_stat = _run_git(repo, ["diff", "--stat"], max_chars=3000)
    pathspecs = focus_files if focus_files else ["."]
    diff_patch = _run_git(
        repo,
        [
            "diff",
            "--",
            *pathspecs,
            ":(exclude)*package-lock.json",
            ":(exclude)graphify-out/*",
            ":(exclude)*.env",
        ],
        max_chars=12000,
    )
    return (
        f"### git status --short\n{status or '(clean)'}\n\n"
        f"### git diff --stat\n{diff_stat or '(no unstaged diff)'}\n\n"
        f"### git diff (scoped, bounded)\n{diff_patch or '(empty diff)'}"
    )


def _format_findings(label: str, review_result: dict) -> list[dict]:
    return [{"source": label, **f} for f in review_result.get("findings", [])]


def _actionable_findings(findings: list[dict], accept_medium: bool = True) -> list[dict]:
    allowed = {"critical", "high", "medium"} if accept_medium else {"critical", "high"}
    return [
        f
        for f in findings
        if str(f.get("severity", "")).strip().lower() in allowed
    ]


def _blocking_findings(findings: list[dict]) -> list[dict]:
    return [
        f
        for f in findings
        if str(f.get("severity", "")).strip().lower() in ("critical", "high")
    ]


PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "acceptance_criteria": {"type": "array", "items": {"type": "string"}},
        "target_files": {"type": "array", "items": {"type": "string"}},
        "steps": {"type": "array", "items": {"type": "string"}},
        "verification_commands": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "acceptance_criteria",
        "target_files",
        "steps",
        "verification_commands",
    ],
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

QA_PLAN_SCHEMA = {
    "type": "object",
    "properties": {
        "commands": {"type": "array", "items": {"type": "string"}},
        "checks": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["commands", "checks"],
}

QA_SCHEMA = {
    "type": "object",
    "properties": {
        "status": {"type": "string", "enum": ["PASSED", "FAILED"]},
        "commands_run": {"type": "array", "items": {"type": "string"}},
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
    "required": ["status", "commands_run", "failures", "summary"],
}


# ---------------------------------------------------------------------------
# Entry execution (runs only inside Antigravity run_workflow environment)
# ---------------------------------------------------------------------------

if "WORKSPACES" in globals() and "args" in globals():
    total_start = time.monotonic()
    repo_root = _repo_root()
    task_args = args or {}
    task = str(task_args.get("task", "")).strip()
    extra_context = str(task_args.get("context", "")).strip()
    if not task:
        raise ValueError(
            'Missing required workflow argument "task". Provide Args={"task": "..."}.'
        )

    raw_max = task_args.get("max_cycles")
    routing = classify_task(
        task=task,
        context=extra_context,
        complexity_override=str(task_args.get("complexity", "auto")),
        security_override=task_args.get("security_sensitive", "auto"),
        max_cycles_override=int(raw_max) if raw_max is not None else None,
    )
    complexity = routing["complexity"]
    security_sensitive = routing["security_sensitive"]
    max_cycles = routing["max_cycles"]
    test_scope = routing["test_scope"]

    metrics = {
        "complexity": complexity,
        "security_sensitive": security_sensitive,
        "test_scope": test_scope,
        "agents_spawned": 0,
        "spawned_roles": [],
        "cycles_used": 0,
        "planning_seconds": 0.0,
        "coding_seconds": 0.0,
        "review_seconds": 0.0,
        "revision_seconds": 0.0,
        "qa_seconds": 0.0,
        "total_seconds": 0.0,
    }

    phase(f"Phase 0: Adaptive Routing ({complexity})")
    log(
        f"Routing -> complexity={complexity}, security_sensitive={security_sensitive}, "
        f"max_cycles={max_cycles}, test_scope={test_scope}"
    )

    plan_data = task_args.get("plan")
    if complexity == "SIMPLE":
        plan_data = {
            "acceptance_criteria": [f"Complete scoped task accurately: {task}"],
            "target_files": [],
            "steps": ["Implement scoped change and run change-relevant checks"],
            "verification_commands": test_scope,
        }
    elif not plan_data:
        phase("Phase 1: Combined Analysis & Planning")
        t0 = time.monotonic()
        metrics["agents_spawned"] += 1
        metrics["spawned_roles"].append(f"research:planner({MODEL_ASSIGNMENTS['orchestrator']})")
        plan_data = await agent(
            f"""Create a concise acceptance criteria + implementation plan for ADM Family Visit.
Reuse AGENTS.md and .agents/rules/* already in context. Read ONLY minimal relevant files (never scan whole repo).

Task:
{task}

Context:
{extra_context or 'None'}

Change-scoped test matrix suggestion: {test_scope}""",
            schema=PLAN_SCHEMA,
            role="Orchestrator - Combined Planner",
            type_name="research",
            workspace="inherit",
            model=MODEL_ASSIGNMENTS["orchestrator"],
        )
        metrics["planning_seconds"] = round(time.monotonic() - t0, 2)
        log("Planned target files:", ", ".join(plan_data["target_files"]))

    # -----------------------------------------------------------------------
    # Development (+ parallel QA test-plan prep for COMPLEX)
    # -----------------------------------------------------------------------
    phase("Phase 3: Development")
    t_code = time.monotonic()
    developer = agent(
        "Follow AGENTS.md and .agents/rules/*.md. Read only relevant files and direct dependencies. Keep output concise.",
        role="Developer",
        type_name="developer",
        workspace="inherit",
        model=MODEL_ASSIGNMENTS["developer"],
    )
    metrics["agents_spawned"] += 1
    metrics["spawned_roles"].append(f"developer({MODEL_ASSIGNMENTS['developer']})")

    dev_prompt = f"""Implement this task strictly within scope. Do not refactor unrelated code.

Task:
{task}

Context:
{extra_context or 'None'}

Plan:
{json.dumps(plan_data, indent=2)}

Run only change-scoped checks ({test_scope}) using Node 24.15.0 on Windows."""

    qa_agent = None
    qa_prepared_plan = None

    if complexity == "COMPLEX":
        qa_agent = agent(
            "You are the read-only QA Engineer. Prepare scoped test plans first, then execute tests after changes.",
            role="QA Engineer",
            type_name="qa-engineer",
            workspace="inherit",
            model=MODEL_ASSIGNMENTS["qa_engineer"],
        )
        metrics["agents_spawned"] += 1
        metrics["spawned_roles"].append(f"qa-engineer({MODEL_ASSIGNMENTS['qa_engineer']})")

        qa_prep_prompt = f"""MODE: TEST PLAN PREPARATION (do NOT run tests yet).
Identify exact minimal scoped test commands and acceptance checks based on:
Task: {task}
Target files: {json.dumps(plan_data['target_files'])}
Acceptance criteria: {json.dumps(plan_data['acceptance_criteria'])}
Recommended scope: {test_scope}"""

        dev_result, qa_prepared_plan = await parallel(
            ["dev", "qa_prep"],
            lambda tag: (
                developer(dev_prompt, DEV_SCHEMA)
                if tag == "dev"
                else qa_agent(qa_prep_prompt, QA_PLAN_SCHEMA)
            ),
        )
    else:
        dev_result = await developer(dev_prompt, DEV_SCHEMA)

    metrics["coding_seconds"] = round(time.monotonic() - t_code, 2)
    log("Developer status:", dev_result["status"])

    # Auto-escalate security audit if developer actually touched security-sensitive files
    actual_changed = dev_result["files_changed"] or _changed_files(repo_root)
    if not security_sensitive and detect_security_sensitive_files(actual_changed):
        security_sensitive = True
        metrics["security_sensitive"] = True
        log("Auto-detected security-sensitive changed files -> enabling Security Auditor.")

    # -----------------------------------------------------------------------
    # Review & Bounded Revision Loop (skipped for SIMPLE)
    # -----------------------------------------------------------------------
    last_code_review = {"decision": "APPROVED", "findings": [], "summary": "Skipped (SIMPLE)"}
    last_security_audit = {
        "decision": "APPROVED",
        "findings": [],
        "summary": "Not security-sensitive",
    }
    blocking: list[dict] = []
    all_findings: list[dict] = []

    if complexity in ("MEDIUM", "COMPLEX") and max_cycles > 0:
        code_reviewer = agent(
            "Read-only Code Reviewer. Inspect only git diff and directly affected files. Never repeat resolved items or report style prefs.",
            role="Code Reviewer",
            type_name="code-reviewer",
            workspace="inherit",
            model=MODEL_ASSIGNMENTS["code_reviewer"],
        )
        metrics["agents_spawned"] += 1
        metrics["spawned_roles"].append(
            f"code-reviewer({MODEL_ASSIGNMENTS['code_reviewer']})"
        )

        security_auditor = None
        if security_sensitive:
            security_auditor = agent(
                "Read-only Security Auditor. Audit auth/RBAC/scopes/validation/secrets/uploads only. Never repeat resolved items.",
                role="Security Auditor",
                type_name="security-auditor",
                workspace="inherit",
                model=MODEL_ASSIGNMENTS["security_auditor"],
            )
            metrics["agents_spawned"] += 1
            metrics["spawned_roles"].append(
                f"security-auditor({MODEL_ASSIGNMENTS['security_auditor']})"
            )

        for cycle in range(1, max_cycles + 1):
            metrics["cycles_used"] = cycle
            phase(f"Phase 4: Independent Review (Cycle {cycle}/{max_cycles})")
            t_rev = time.monotonic()
            snapshot = _git_snapshot(repo_root, actual_changed or None)

            rev_prompt = f"""Review Cycle {cycle}/{max_cycles}. Read only changed files & direct deps.
Task: {task}
Acceptance criteria: {json.dumps(plan_data['acceptance_criteria'])}
Developer summary: {dev_result['summary']}
{snapshot}"""

            if security_auditor is not None:
                sec_prompt = f"""Security Audit Cycle {cycle}/{max_cycles}. Focus strictly on security risks in changed files.
Task: {task}
Changed files: {json.dumps(actual_changed)}
{snapshot}"""
                last_code_review, last_security_audit = await parallel(
                    ["review", "security"],
                    lambda tag: (
                        code_reviewer(rev_prompt, REVIEW_SCHEMA)
                        if tag == "review"
                        else security_auditor(sec_prompt, REVIEW_SCHEMA)
                    ),
                )
            else:
                last_code_review = await code_reviewer(rev_prompt, REVIEW_SCHEMA)

            metrics["review_seconds"] = round(
                metrics["review_seconds"] + (time.monotonic() - t_rev), 2
            )

            all_findings = _format_findings("code-reviewer", last_code_review) + (
                _format_findings("security-auditor", last_security_audit)
                if security_auditor is not None
                else []
            )
            blocking = _blocking_findings(all_findings)
            actionable = _actionable_findings(all_findings, accept_medium=True)

            if len(blocking) == 0 and (
                last_code_review["decision"] == "APPROVED"
                and last_security_audit["decision"] == "APPROVED"
            ):
                log("Review gate satisfied.")
                break

            if cycle == max_cycles or len(actionable) == 0:
                log(f"Stopping review loop at cycle {cycle} (blocking={len(blocking)}).")
                break

            phase(f"Phase 5: Bounded Fix (Cycle {cycle}/{max_cycles})")
            t_fix = time.monotonic()
            dev_result = await developer(
                f"""Fix confirmed Critical, High, and acceptance-relevant Medium findings only. Ignore Low optional items if unnecessary.
Re-run only affected checks.

Findings:
{json.dumps(actionable, indent=2)}""",
                schema=DEV_SCHEMA,
            )
            metrics["revision_seconds"] = round(
                metrics["revision_seconds"] + (time.monotonic() - t_fix), 2
            )
            actual_changed = dev_result["files_changed"] or _changed_files(repo_root)

        del code_reviewer
        if security_auditor is not None:
            del security_auditor

    # -----------------------------------------------------------------------
    # Scoped QA Execution (MEDIUM / COMPLEX only)
    # -----------------------------------------------------------------------
    qa_result = {
        "status": "PASSED" if dev_result["status"] == "COMPLETED" else "FAILED",
        "commands_run": dev_result["tests_run"],
        "failures": [],
        "summary": "Developer ran change-scoped checks (SIMPLE path)",
    }

    if complexity in ("MEDIUM", "COMPLEX"):
        phase("Phase 6: Scoped QA Verification")
        t_qa = time.monotonic()
        if qa_agent is None:
            qa_agent = agent(
                "You are the read-only QA Engineer. Run only change-scoped tests; never repeat unaffected passing tests.",
                role="QA Engineer",
                type_name="qa-engineer",
                workspace="inherit",
                model=MODEL_ASSIGNMENTS["qa_engineer"],
            )
            metrics["agents_spawned"] += 1
            metrics["spawned_roles"].append(
                f"qa-engineer({MODEL_ASSIGNMENTS['qa_engineer']})"
            )

        qa_exec_prompt = f"""MODE: SCOPED TEST EXECUTION.
Run ONLY tests affected by changed files ({json.dumps(actual_changed)}) and skip tests already passed by Developer unless affected.
Prepared plan: {json.dumps(qa_prepared_plan) if qa_prepared_plan else json.dumps(plan_data['verification_commands'])}
Developer tests already run: {json.dumps(dev_result['tests_run'])}
Acceptance criteria: {json.dumps(plan_data['acceptance_criteria'])}"""

        qa_result = await qa_agent(qa_exec_prompt, QA_SCHEMA)
        if qa_result["status"] != "PASSED":
            t_fix = time.monotonic()
            dev_result = await developer(
                f"Fix QA failures concisely and re-run failing checks:\n{json.dumps(qa_result['failures'], indent=2)}",
                schema=DEV_SCHEMA,
            )
            metrics["revision_seconds"] = round(
                metrics["revision_seconds"] + (time.monotonic() - t_fix), 2
            )
            qa_result = await qa_agent(
                f"Re-run ONLY previously failed checks to confirm fix:\n{json.dumps(qa_result['failures'], indent=2)}",
                schema=QA_SCHEMA,
            )
        metrics["qa_seconds"] = round(time.monotonic() - t_qa, 2)
        del qa_agent

    del developer

    # -----------------------------------------------------------------------
    # Final Gate & Performance Report
    # -----------------------------------------------------------------------
    phase("Phase 8: Final Gate & Performance Telemetry")
    passed = (
        dev_result["status"] == "COMPLETED"
        and len(blocking) == 0
        and last_code_review["decision"] == "APPROVED"
        and last_security_audit["decision"] == "APPROVED"
        and qa_result["status"] == "PASSED"
    )
    final_status = "PASSED" if passed else "NOT PASSED"
    metrics["total_seconds"] = round(time.monotonic() - total_start, 2)

    report = {
        "status": final_status,
        "routing": routing,
        "files_changed": actual_changed,
        "review_decision": last_code_review["decision"],
        "security_decision": last_security_audit["decision"],
        "qa_status": qa_result["status"],
        "blocking_findings": blocking,
        "performance_metrics": metrics,
    }
    log(f"FINAL STATUS: {final_status} | Agents={metrics['agents_spawned']} | Total={metrics['total_seconds']}s")
    print(json.dumps(report, indent=2))
