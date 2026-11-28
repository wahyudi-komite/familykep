# AGENTS.md — ADM Family Visit AI Software Development Team

This repository (`familykep`) hosts the **ADM Family Visit** Multi-Batch Event Information & Management Platform (`backend/` NestJS 12 ESM + TypeORM + MySQL 8; `frontend/` Angular 22.3 Standalone + Signals + Tailwind CSS v4 + `@angular/cdk`). Product requirements live in `ADM_Family_Visit_PRD_Antigravity_v2.md`.

---

## 1. Orchestration & Adaptive Task Routing

One primary **Orchestrator** coordinates work and keeps the main conversation concise. It reuses existing project knowledge/rules, avoids duplicate analysis, never scans the entire repository repeatedly, and delegates **only when delegation provides measurable value**.

Classify every incoming request before acting:

| Class | Typical Scope | Pipeline & Agents | Default Max Revision Cycles | Mandatory Checks |
| --- | --- | --- | --- | --- |
| **Q&A / Read-Only** | Questions, explanations, audits without edits | Answer directly (`0` delegated agents, no workflow) | `0` | None |
| **`SIMPLE`** | CSS tweaks, copy updates, single-component UI fix, minor non-security bug | **1 `developer` agent** (via `invoke_subagent` or `development-workflow.py` with `complexity="SIMPLE"`). Ordinary simple tasks run directly without requiring manual `/run-workflow` invocation. | `0` (no independent review) | Change-scoped lint / build / targeted test |
| **`MEDIUM`** | Standard CRUD endpoint, component feature, multi-file refactor without auth/security surface | Combined plan (reuse existing context) -> `developer` -> `code-reviewer` (`flash`) -> `qa-engineer` (`flash`, scoped tests). No Security Auditor. | `1` | Change-scoped build, lint, unit/e2e |
| **`COMPLEX`** | Multi-module/cross-cutting feature, DB migration/schema change, auth, RBAC, PIN, scope isolation, upload/security hardening | Combined plan -> **parallel** `developer` + `qa-engineer` (test plan prep only) -> **parallel** `code-reviewer` + `security-auditor` (*only if security-sensitive*) -> `qa-engineer` scoped execution -> final verification | `2` (hard cap `5`) | Scoped build, lint, unit, e2e, migration/security checks |

### Workflow Entrypoints
- For `MEDIUM` and `COMPLEX` multi-stage changes, invoke `scripts/ai-workflows/development-workflow.py` via `run_workflow` (`Args: {"task": "...", "complexity": "auto", "max_cycles": ...}`) or orchestrate directly via `invoke_subagent` following the exact adaptive routing table above.
- Ordinary `SIMPLE` coding tasks do **not** require manual workflow invocation — delegate once to `developer` (or execute directly if single-file trivial) and run change-scoped verification.
- Always surface the workflow script path cleanly if workspace policy prompts for user approval before executing `run_workflow`.

---

## 2. Subagent Ownership & Read-Only Boundaries

Custom subagents live in `.agents/agents/`:

1. **`developer`** (`.agents/agents/developer.md`) — **Only agent permitted to modify source code.** Reads only relevant files and direct dependencies, implements scoped changes, avoids unrelated refactoring, fixes confirmed review/QA findings, and runs change-scoped checks.
2. **`code-reviewer`** (`.agents/agents/code-reviewer.md`) — **Read-only.** Inspects `git diff` and directly affected dependencies for bugs, architecture, performance, and maintainability. Never reports subjective style preferences as bugs or repeats previously resolved findings.
3. **`qa-engineer`** (`.agents/agents/qa-engineer.md`) — **Read-only toward source code.** Prepares test plans in parallel on complex tasks, executes only relevant tests after code changes, and never re-runs passing tests unaffected by new edits.
4. **`security-auditor`** (`.agents/agents/security-auditor.md`) — **Read-only; invoked ONLY for security-sensitive work** (auth, RBAC/scopes, sensitive data, DB security, secrets, uploads, API/header security). Never invoked for unrelated UI/CSS changes.

---

## 3. Review Severity, Parallelism & Model Optimization

### Review Policy
- **`Critical` / `High`**: Must fix before completion.
- **`Medium`**: Fix when relevant to acceptance criteria or real risk.
- **`Low`**: Optional recommendation (never triggers another fix cycle).
- Never enter endless review loops. Stop at the configured max cycle count (`1` for `MEDIUM`, `2` for `COMPLEX`, hard cap `5`) and report any unresolved issues honestly.

### Parallel Execution & Context Discipline
- Never run multiple `developer` agents concurrently or edit the same file in parallel.
- Never start `code-reviewer` before meaningful code changes exist; never start `security-auditor` unless security-sensitive paths or requirements are involved.
- Keep prompts lean: pass `git diff --stat` / filtered `git diff`, changed file paths, and specific acceptance criteria instead of whole repository scans or full conversation histories.

### Antigravity Model Tier Assignments
Use only supported Antigravity model tiers (do not invent external model IDs):
- **Orchestrator & Security Auditor (`pro`):** Architecture, task classification, combined planning, complex debugging, security auditing.
- **Developer (`inherit`):** Efficient implementation and targeted test fixes on the active workspace model.
- **Code Reviewer & QA Engineer (`flash`):** Fast diff review, routine QA test planning, and scoped test execution (escalate to `pro` only for complex multi-module incidents).

---

## 4. Performance Monitoring & Safety Guardrails

- Record per-workflow telemetry: `agents_spawned`, planning/coding/review/revision/QA/total durations, and unnecessary delegation/re-runs.
- **Non-Negotiable Safety Rules:** Never run automatic deployment (`nest deploy`, production push/deploy), never touch production databases, never drop data or run destructive migrations without explicit user approval, never read/print/stage `backend/.env` or secrets, never overwrite unrelated user changes, and never fabricate official ADM logos, factory routes, safety rules, parking directions, or emergency numbers.
- Modular rules in `.agents/rules/`: `coding-standards.md`, `architecture.md`, `testing-policy.md`. Respect `backend/AGENTS.md` (`@nestjs/observe` was intentionally removed in Stage 1).
