# Graph Report - familykep  (2026-12-09)

## Corpus Check
- 119 files · ~51,174 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 806 nodes · 1458 edges · 47 communities (36 shown, 11 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.77)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `efbc4c44`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]

## God Nodes (most connected - your core abstractions)
1. `HomeDashboardStateService` - 44 edges
2. `UsersService` - 31 edges
3. `UserEntity` - 29 edges
4. `BatchEntity` - 23 edges
5. `AuthService` - 21 edges
6. `compilerOptions` - 20 edges
7. `AuthService` - 19 edges
8. `scripts` - 18 edges
9. `AuthenticatedUser` - 18 edges
10. `RoleEntity` - 17 edges

## Surprising Connections (you probably didn't know these)
- `AuthService` --semantically_similar_to--> `refreshInFlight$ (shared refresh dedupe)`  [INFERRED] [semantically similar]
  backend/src/auth/auth.service.ts → frontend/src/app/core/interceptors/auth.interceptor.ts
- `Home View (Authenticated Landing Page)` --semantically_similar_to--> `Frontend withCredentials + localStorage Profile Only`  [INFERRED] [semantically similar]
  frontend/src/app/home/home.component.html → docs/AUTHENTICATION.md
- `Home Session Metadata Panel` --shares_data_with--> `RBAC Model (roles, permissions, role_permissions, users.role_id)`  [INFERRED]
  frontend/src/app/home/home.component.html → docs/AUTHENTICATION.md
- `AuthService` --references--> `Auth Models (AuthUser / AuthRole / LoginRequest / ChangePasswordRequest)`  [EXTRACTED]
  backend/src/auth/auth.service.ts → frontend/src/app/core/models/auth.models.ts
- `AuthService` --shares_data_with--> `AuthUser`  [EXTRACTED]
  backend/src/auth/auth.service.ts → frontend/src/app/core/models/auth.models.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Global Guard Pipeline (Throttler -> JWT -> Permissions)** — app_module, jwt_auth_guard, permissions_guard, public_decorator, permissions_decorator [EXTRACTED 1.00]
- **HttpOnly Cookie Token Lifecycle (issue, verify, rotate, clear)** — auth_controller, auth_config_runtime, auth_config_cookie_options, auth_service, jwt_auth_guard [INFERRED 0.90]
- **Authenticated Identity Propagation via request.user** — authenticated_user_interface, authenticated_request_interface, jwt_auth_guard, permissions_guard, current_user_decorator [INFERRED 0.85]
- **Auth relational schema (users ↔ roles ↔ permissions)** — initialauth_migration, user_entity, role_entity, permission_entity [EXTRACTED 1.00]
- **User listing request flow (controller → service → role/permission relations)** — usersmodule_module, userscontroller_controller, usersservice_service, user_entity, role_entity, permission_entity [INFERRED 0.85]
- **Configuration & database bootstrap pipeline** — main_bootstrap, envvalidation_validateenvironment, databaseconfig_builddatabaseoptions, datasource_appdatasource [INFERRED 0.80]
- **Frontend Auth Session Flow (login, guard, 401 refresh, logout)** — auth_service_authservice, auth_guard_functions, auth_interceptor_fn, login_component_logincomponent, home_component_homecomponent [EXTRACTED 0.95]
- **Angular Standalone Bootstrap Chain (main -> appConfig -> routes -> root component)** — main_bootstrap_entry, app_config_application_config, app_routes_routes, app_root_component [EXTRACTED 0.95]
- **Frontend Build and TypeScript Toolchain** — angular_workspace_config, package_frontend_manifest, tsconfig_root_config, tsconfig_app_config, tsconfig_spec_config [INFERRED 0.85]
- **Login to Session to Home Flow** — login_login_form, authentication_login_endpoint, authentication_jwt_cookie_session, authentication_me_endpoint, home_home_view [INFERRED 0.85]
- **RBAC Enforcement Surface** — authentication_rbac_model, authentication_permissions_guard, authentication_jwt_auth_guard, home_permission_card [INFERRED 0.80]
- **Documented Security Posture Set** — authentication_bcrypt_hashing, authentication_login_throttling, authentication_refresh_rotation, authentication_jwt_env_config, home_security_checklist [INFERRED 0.80]

## Communities (47 total, 11 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (29): AddUserTokenVersion Migration (1733000001000), App e2e Spec, ACCESS_SECRET, REFRESH_SECRET, AppDataSource, buildDatabaseOptions(), AppDataSource (TypeORM CLI DataSource), CurrentUser (+21 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (25): AuthModule, BatchesModule, findJwtSecretProblems(), isValidDuration(), isValidHttpUrl(), isValidPort(), NODE_ENVIRONMENTS, NodeEnvironment (+17 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (32): Angular Workspace Configuration, appConfig (Application Config), App Root Component, Application Routes, App Component Tests, AuthRuntimeConfig, getAccessTokenCookieOptions(), getAuthRuntimeConfig() (+24 more)

### Community 3 - "Community 3"
Cohesion: 0.15
Nodes (6): environment, AuthRole, AuthUser, ChangePasswordRequest, LoginRequest, AuthService

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (30): Angular App Shell (router-outlet), Authentication Layer (ADM Family Visit), bcrypt 12-Round Password Hashing (salt + password), POST /api/v1/auth/change-password, cpasswd First-Login Password Change Flag, Employee Day 2026 Application, Frontend withCredentials + localStorage Profile Only, InitialAuth Migration (1733000000000-InitialAuth.ts) (+22 more)

### Community 5 - "Community 5"
Cohesion: 0.15
Nodes (21): App Controller, App Controller Spec, App Service, Cookie Option Builders, parseDurationToMs, Auth Runtime Config, Auth Controller, Auth Module (+13 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (30): dependencies, @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/router, postcss (+22 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (41): build, serve, test, builder, configurations, defaultConfiguration, options, cli (+33 more)

### Community 8 - "Community 8"
Cohesion: 0.19
Nodes (5): BatchesController, BatchesService, CreateBatchDto, UpdateBatchDto, BatchStatus

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, incremental, isolatedModules (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (43): author, dependencies, bcryptjs, class-transformer, class-validator, cookie-parser, dotenv, mysql2 (+35 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (19): devDependencies, @nestjs/cli, @nestjs/mau, @nestjs/schematics, @nestjs/testing, oxlint, oxlint-tsgolint, prettier (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (18): 1. Intent & alasan, 2. Goals, 3. Non-goals, 4. Anti-goals, 5. Constraints, 6. Pendekatan yang dipertimbangkan, 7.1 Model data, 7.2 API (+10 more)

### Community 13 - "Community 13"
Cohesion: 0.22
Nodes (7): App, appConfig, routes, authGuard(), guestGuard(), requirePasswordChangedGuard(), authInterceptor()

### Community 14 - "Community 14"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (6): compilerOptions, rootDir, exclude, extends, include, tsconfig.json (ESM nodenext, decorators)

### Community 16 - "Community 16"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 21 - "Community 21"
Cohesion: 0.29
Nodes (6): ChipOption, HorizontalChipsComponent, AppIconComponent, MobileCardListComponent, MobileFabComponent, RundownDisplayComponent

### Community 22 - "Community 22"
Cohesion: 0.14
Nodes (13): Audit UI/UX — Family Visit Portal (Frontend), Checklist tindak lanjut, Fondasi, Metode, P0 — Perlu segera diperbaiki, P1 — Penting, tapi tidak memblokir, P2 — Perbaikan bertahap, Quick wins (½–1 hari) (+5 more)

### Community 23 - "Community 23"
Cohesion: 0.07
Nodes (6): CreateRoleRequest, RolePermissionItem, RoleSummary, UpdateRoleRequest, RolesService, HomeDashboardStateService

### Community 24 - "Community 24"
Cohesion: 0.18
Nodes (10): BatchItem, BatchStatus, CreateBatchRequest, UpdateBatchRequest, BatchesService, extractSeriesPrefix(), getItemStatus(), getRundownTimelineStatuses() (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.18
Nodes (5): RundownController, AssignParticipantDto, CopyRundownDto, CreateRundownItemDto, UpdateRundownItemDto

### Community 26 - "Community 26"
Cohesion: 0.11
Nodes (7): REGISTERED_ENTITIES, REGISTERED_MIGRATIONS, InitialAuth1733000000000, AddUserTokenVersion1733000001000, CreateBatchesTable1733000002000, AddRundownAndBatchAssignment1733000003000, AddUserWaAndFamilyStatus1733000004000

### Community 27 - "Community 27"
Cohesion: 0.18
Nodes (10): Authentication, Database, Endpoints, Environment, Login request, Login response, Runbook, Security notes (+2 more)

### Community 28 - "Community 28"
Cohesion: 0.29
Nodes (6): AssignParticipantResponse, BatchParticipantsResponse, MeRundownResponse, ParticipantSummary, BatchEntity, BatchRundownEntity

### Community 29 - "Community 29"
Cohesion: 0.21
Nodes (3): MobileCardItem, HomeMobileComponent, NavSectionId

### Community 30 - "Community 30"
Cohesion: 0.17
Nodes (10): AppIconName, CreateRundownRequest, RundownItem, UpdateRundownRequest, RundownService, AccessEntry, BatchDetailTab, ChipItem (+2 more)

### Community 31 - "Community 31"
Cohesion: 0.19
Nodes (6): AllowedUserRole, CreateUserRequest, PlatformUserSummary, ResetUserPasswordRequest, UpdateUserRequest, UsersService

### Community 32 - "Community 32"
Cohesion: 0.23
Nodes (7): AssignParticipantResponse, BatchParticipantsResponse, BatchParticipantSummary, MeRundownBatch, MeRundownResponse, BatchParticipantsService, MeRundownService

### Community 33 - "Community 33"
Cohesion: 0.24
Nodes (3): BatchFormComponent, BrandMarkComponent, UserFormComponent

### Community 46 - "Community 46"
Cohesion: 0.67
Nodes (3): Nest CLI Config, Oxlint Config, Backend Package Manifest

## Ambiguous Edges - Review These
- `Login DTO` → `AuthenticatedUser Interface`  [AMBIGUOUS]
  backend/src/auth/dto/login.dto.ts · relation: conceptually_related_to

## Knowledge Gaps
- **215 isolated node(s):** `{ ObserveModule, ObserveInstrument }`, `SYSTEM_ROLES`, `BatchDetailTab`, `UserSortKey`, `AccessEntry` (+210 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Login DTO` and `AuthenticatedUser Interface`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `AuthService` connect `Community 2` to `Community 0`, `Community 3`, `Community 5`?**
  _High betweenness centrality (0.235) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `Community 3` to `Community 33`, `Community 2`, `Community 21`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Why does `UserEntity` connect `Community 0` to `Community 1`, `Community 26`, `Community 28`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `UsersService` (e.g. with `AddUserTokenVersion Migration (1733000001000)` and `PermissionEntity`) actually correct?**
  _`UsersService` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `{ ObserveModule, ObserveInstrument }`, `SYSTEM_ROLES`, `BatchDetailTab` to the rest of the system?**
  _215 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.056943056943056944 - nodes in this community are weakly interconnected._