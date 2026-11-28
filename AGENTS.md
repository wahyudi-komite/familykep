# AGENTS.md — ADM Family Visit AI Software Development Team

This repository (`familykep`) hosts the **ADM Family Visit** Multi-Batch Event Information & Management Platform (`backend/` NestJS 12 ESM + TypeORM + MySQL 8; `frontend/` Angular 22.3 Standalone + Signals + Tailwind CSS v4 + `@angular/cdk`). Product requirements are defined in `ADM_Family_Visit_PRD_Antigravity_v2.md` (Product Source of Truth).

---

## 1. Mandatory Development Workflow Rule (Full Automatic)

- **Code-Changing Tasks MUST Use the Reusable Workflow:** Every request that modifies application code, migrations, tests, styles, or build configs **MUST** execute the official Dynamic Workflow at `scripts/ai-workflows/development-workflow.py` via Antigravity's `run_workflow` tool:
  - Set `ScriptPath` to `<workspace>/scripts/ai-workflows/development-workflow.py`.
  - Pass `Args` containing `{"task": "<clear task specification>", "context": "<optional scope/files/notes>", "max_cycles": 5}`.
  - Set a concise `Description` summarizing the task.
- **No Unnecessary Workflow for Pure Questions/Analysis:** Tasks that only ask questions, request explanations, audit existing files read-only, or inspect repository state without editing code do **not** run the workflow.
- **First-Time Execution Transparency:** If workspace execution policies require user approval before running `run_workflow` or executing `scripts/ai-workflows/development-workflow.py`, present the script path and intended parameters cleanly for approval before executing.

---

## 2. AI Team Roles & Strict Ownership

Custom subagents live in `.agents/agents/`:

1. **`developer`** (`.agents/agents/developer.md`) — **Only agent permitted to edit source code.** Implements plans, fixes Reviewer/Security/QA findings, writes/updates tests, and runs targeted verification. Never changes requirements without user approval.
2. **`code-reviewer`** (`.agents/agents/code-reviewer.md`) — **Independent & strictly read-only.** Reviews changes for correctness, maintainability, architecture, performance, and security (`Critical` / `High` / `Medium` / `Low` with `file`, `location`, `reason`, `impact`, `recommendation`). Re-verifies fixes across iterations.
3. **`security-auditor`** (`.agents/agents/security-auditor.md`) — **Independent & strictly read-only.** Audits auth, RBAC/scope isolation, input validation, injection, sensitive data exposure, secret hygiene, and dependencies (`Critical` / `High` / `Medium` / `Low`).
4. **`qa-engineer`** (`.agents/agents/qa-engineer.md`) — **Independent & read-only toward source code.** Runs build, lint, unit, e2e/integration, and regression checks; verifies PRD acceptance criteria; reports exact reproduction steps on failure.

### Iterative Review Gate
- Maximum **5** review/fix cycles in Phase 4 & Phase 5.
- Reviewer and Security Auditor run **in parallel** and retain context across cycles to verify fixes.
- **NEVER complete or mark a task `PASSED` if any `Critical` or `High` finding remains unresolved** or if QA verification fails.
- Avoid concurrent edits to the same file; only `developer` performs file mutations.

---

## 3. Non-Negotiable Safety & Integrity Guardrails

- **No Automatic Deployment:** Never run deploy scripts (`nest deploy`, CI triggers, server uploads) or push/deploy to production.
- **No Production Database Changes:** Never connect to or modify any production database.
- **No Destructive Data Operations:** Never drop tables/data or generate/run destructive migrations without explicit user approval.
- **Secrets Protection:** Never read, print, log, or stage `backend/.env` or credential secrets.
- **No Fabricated ADM Content:** Never invent official ADM logos/branding, factory tour routes, safety rules, parking directions, or emergency numbers — preserve placeholder workflows when official content is pending.
- **Backend Package Coexistence:** Respect NestJS guidance in `backend/AGENTS.md` (note: `@nestjs/observe` was intentionally removed in Stage 1 per user decision; do not reinstall it unless instructed).

---

## 4. Modular Project Rules

All workspace rules live in `.agents/rules/` and stay loaded automatically:
- `.agents/rules/coding-standards.md` — TypeScript/NestJS ESM, Angular 22 Signals/Tailwind, formatting, linting, and Windows PowerShell rules.
- `.agents/rules/architecture.md` — Multi-Batch/Sub-batch domain invariants, scope isolation, storage abstraction, and module layout.
- `.agents/rules/testing-policy.md` — Exact build, lint, unit, e2e, and acceptance verification gates.
