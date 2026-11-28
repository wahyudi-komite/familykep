---
trigger: always_on
---

# Testing & Quality Policy (`ADM Family Visit`)

## Verified Commands (Run with Node `v24.15.0` on `PATH`)
- **Backend Build:** `npm --prefix backend run build` (`nest build`)
- **Backend Lint:** `npm --prefix backend run lint` (`oxlint --type-aware src/ test/`)
- **Backend Unit Tests:** `npm --prefix backend test` (`vitest run`)
- **Backend E2E Tests:** `npm --prefix backend run test:e2e` (`vitest run --config ./vitest.config.e2e.ts`)
- **Backend Migrations Status:** `npm --prefix backend run migration:show` (against local MySQL 8 `familykep`)
- **Frontend Production Build:** `npm --prefix frontend run build` (`ng build`, initial bundle MUST stay `< 500 kB` with 0 errors/warnings)
- **Frontend Unit Tests:** `npm --prefix frontend run test -- --watch=false` (`ng test` via Vitest + jsdom)

## Test Placement & Conventions
- **Backend Unit Tests (`*.spec.ts`):** Colocated beside services/guards/controllers using Vitest (`vi.fn()`, `Test.createTestingModule`). Test RBAC, scope isolation, active-state independence, verification gates, and PIN hashing/rate-limiting rules.
- **Backend E2E Tests (`backend/test/*.e2e-spec.ts`):** Test full HTTP contracts, `ValidationPipe` rejection (`400`), auth guards (`401`/`403`), and DB interactions without mocking away core invariants.
- **Frontend Unit Tests (`frontend/src/**/*.spec.ts`):** Colocated beside components/services/guards using `TestBed`, `provideHttpClient()`, `provideHttpClientTesting()`, and `HttpTestingController.verify()`.
  - When testing forms using `FormsModule` / `[(ngModel)]` under Vitest + jsdom, `await fixture.whenStable()` after initial render and input events, then click `button[type="submit"]`.

## Mandatory Release / Done Gate
- Do not claim any check passes unless executed **after the final edit** and observed passing cleanly.
- Do not relax assertions or skip failing tests to force a pass.
- Any task modifying code must pass:
  1. All relevant backend and/or frontend build, lint, unit, and e2e tests.
  2. Independent Code Reviewer & Security Auditor sign-off with **0 unresolved `Critical` or `High` findings**.
  3. Clean `git diff` review verifying no unrelated files, temporary artifacts, or `.env` secrets were touched.
