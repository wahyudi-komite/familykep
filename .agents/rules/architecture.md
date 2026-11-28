---
trigger: always_on
---

# Architecture & Domain Invariants (`ADM Family Visit`)

## Repository Structure
- `ADM_Family_Visit_PRD_Antigravity_v2.md` — Product Source of Truth.
- `backend/` — NestJS 12 REST API (`/api/v1` global prefix, Swagger `/api/docs`, static media at `/uploads`).
  - Modules (`backend/src/`): `auth`, `roles`, `users`, `admin-scopes`, `batches`, `sub-batches`, `participants`, `assignments`, `me`, `public`, `content-resolution`, `agenda`, `factory-routes`, `event-content`, `media`, `storage`, `platform-settings`, `audit-logs`, `database`, `common`.
- `frontend/` — Angular 22.3 SPA (`src/app/`):
  - `core/` (`guards`, `interceptors`, `models`, `services`)
  - `public/` (`layout`, `home`, `batches`, `sub-batches`, `information`, `activities`, `shared`)
  - `participant/` (`my-schedule`)
  - `admin/` (`login`, `layout`, `dashboard`, `batches`, `active-control`, `participants`, `content`, `media`, `settings`, `shared`)
  - `shared/` (`components/icon`, `status-badge`, `placeholder-notice`, `empty-state`)

## Multi-Batch & Multi-Sub-batch Core Rules
1. **Strict Hierarchy:** `Batch` (1) -> `Sub-batch` (N) with `uq_sub_batches_batch_code` (`batch_id, code`) and composite FK integrity `(sub_batch_id, batch_id)` on `participant_assignments` and `admin_scopes`.
2. **Independent Sub-batch Identity:** Each Sub-batch can have independent dates, start/end times, venue, `eventConceptOverride`, rundown (`agenda`), `factory-route`, preparation checklist, parking, activities, emergency contacts, and announcements.
3. **Decoupled Active Control:** `isActive` and `showInActiveHome` are explicitly controlled by Admins, independent of `PublishStatus` (`DRAFT` / `PUBLISHED` / `ARCHIVED`) and event dates. Multiple Sub-batches across the same or different Batches may be active simultaneously on Home.
4. **Scoped Content Resolution (`ContentResolutionModule`):** Public Sub-batch endpoints resolve `SUB_BATCH -> BATCH -> GLOBAL` only. Sibling Sub-batches and different Batches **never** leak into or override each other; creating a new Batch never copies or mutates prior Batches.
5. **Participant Auth vs Public Browsing:** Participant login uses `Participant Code + Admin-issued 6-digit PIN` (bcrypt-hashed, `@Throttle` rate-limited `5/min`, admin resettable; never date of birth) solely to unlock personal **My Sub-batch** (`/api/v1/me*` & `mySubBatch` in `/public/home`). Published Batches/Sub-batches remain browsable by everyone.
6. **Verification & Honesty Gates:** Backend blocks publishing Factory Routes and Emergency Contacts unless `isVerified === true`. Pending official ADM content renders explicit placeholder notices.
7. **Media Storage Abstraction:** Uploads flow through `STORAGE_PROVIDER` (`LocalStorageProvider` in P0) so future Cloudflare R2 migration does not alter business services.
8. **RBAC:** `SUPER_ADMIN` (full access, batch creation, settings, audit logs), `EVENT_ADMIN` (restricted via `AdminScopesService` & `ScopeOwnershipService` to assigned Batch/Sub-batch scopes), `PARTICIPANT` (personal `/me` endpoints only).
