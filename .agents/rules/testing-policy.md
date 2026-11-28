---
trigger: always_on
---

# Testing & Quality Policy (`ADM Family Visit`)

## Verified Commands (Run with Node `v24.15.0` on `PATH`)
- **Backend Build:** `npm --prefix backend run build` (`nest build`)
- **Backend Lint:** `npm --prefix backend run lint` (`oxlint --type-aware src/ test/`)
- **Backend Unit Tests:** `npm --prefix backend test` (`vitest run`, supports targeted path e.g. `npx --prefix backend vitest run <file>`)
- **Backend E2E Tests:** `npm --prefix backend run test:e2e` (`vitest run --config ./vitest.config.e2e.ts`)
- **Backend Migrations Status:** `npm --prefix backend run migration:show`
- **Frontend Production Build:** `npm --prefix frontend run build` (`ng build`, initial bundle `< 500 kB`, 0 warnings/errors)
- **Frontend Unit Tests:** `npm --prefix frontend run test -- --watch=false` (supports `-- --include=<spec>`)

## Change-Scoped Test Optimization Matrix
Select the minimum complete verification set from the actual changed files—do **not** run full backend+frontend regression for localized changes, and do **not** re-run already-passing tests unaffected by subsequent edits:

| Change Type | Required Scoped Verification |
| --- | --- |
| **CSS / Styling / Copy only (`SIMPLE`)** | `frontend build` (plus affected component spec if template bindings changed) |
| **Frontend UI Component / Service** | Targeted component/service `*.spec.ts` + `frontend build` |
| **Backend API / Service / DTO** | `backend lint` + `backend build` + targeted unit `*.spec.ts` + relevant `*.e2e-spec.ts` |
| **Database Entity / Migration** | `backend build` + `backend migration:show` (and migration/e2e test if applicable) |
| **Auth / RBAC / Security / Headers / Uploads** | Auth/RBAC unit & e2e security tests + `backend/frontend build` + `npm audit --omit=dev` (if deps changed) |

Never skip tests required by the changed scope merely for speed.

## Test Conventions & Release Gate
- Backend Vitest mocks use `vi.fn()`; Frontend Angular tests using `FormsModule`/`[(ngModel)]` in jsdom use `await fixture.whenStable()` + `button[type="submit"].click()` and `HttpTestingController.verify()`.
- Never relax assertions or hide failures. Do not report any check as passing unless observed cleanly after the final affected edit.
