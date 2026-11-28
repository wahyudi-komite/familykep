# Graph Report - familykep  (2026-11-28)

## Corpus Check
- 258 files · ~116,652 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1299 nodes · 2505 edges · 104 communities (92 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fb48dd13`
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
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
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
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 85|Community 85]]
- [[_COMMUNITY_Community 86|Community 86]]
- [[_COMMUNITY_Community 87|Community 87]]
- [[_COMMUNITY_Community 88|Community 88]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 90|Community 90]]
- [[_COMMUNITY_Community 91|Community 91]]
- [[_COMMUNITY_Community 92|Community 92]]
- [[_COMMUNITY_Community 93|Community 93]]
- [[_COMMUNITY_Community 94|Community 94]]
- [[_COMMUNITY_Community 95|Community 95]]
- [[_COMMUNITY_Community 96|Community 96]]
- [[_COMMUNITY_Community 97|Community 97]]
- [[_COMMUNITY_Community 98|Community 98]]
- [[_COMMUNITY_Community 99|Community 99]]
- [[_COMMUNITY_Community 100|Community 100]]
- [[_COMMUNITY_Community 101|Community 101]]
- [[_COMMUNITY_Community 102|Community 102]]

## God Nodes (most connected - your core abstractions)
1. `AdminApiService` - 82 edges
2. `AuthenticatedUser` - 76 edges
3. `AdminContentComponent` - 49 edges
4. `RoleCode` - 36 edges
5. `BatchEntity` - 32 edges
6. `SubBatchEntity` - 28 edges
7. `PublishStatus` - 23 edges
8. `AdminScopesService` - 22 edges
9. `UsersService` - 22 edges
10. `AuditLogsService` - 20 edges

## Surprising Connections (you probably didn't know these)
- `AuthLoginResponse` --references--> `AuthenticatedUser`  [EXTRACTED]
  backend/src/auth/auth.service.ts → backend/src/common/interfaces/authenticated-user.interface.ts
- `AdminNavLink` --references--> `AppIconName`  [EXTRACTED]
  frontend/src/app/admin/layout/admin-shell.component.ts → frontend/src/app/shared/components/icon/app-icon.component.ts
- `PublicNavItem` --references--> `AppIconName`  [EXTRACTED]
  frontend/src/app/public/layout/public-shell.component.ts → frontend/src/app/shared/components/icon/app-icon.component.ts
- `BadgeStyleConfig` --references--> `AppIconName`  [EXTRACTED]
  frontend/src/app/shared/components/status-badge/status-badge.component.ts → frontend/src/app/shared/components/icon/app-icon.component.ts
- `AdminScopeEntity` --references--> `UserEntity`  [EXTRACTED]
  backend/src/admin-scopes/entities/admin-scope.entity.ts → backend/src/users/entities/user.entity.ts

## Import Cycles
- None detected.

## Communities (104 total, 12 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.11
Nodes (18): scripts, build, deploy, format, lint, migration:revert, migration:run, migration:show (+10 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (31): dependencies, @angular/cdk, @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/router (+23 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (40): build, serve, test, builder, configurations, defaultConfiguration, options, cli (+32 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, incremental, isolatedModules (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (18): devDependencies, @nestjs/cli, @nestjs/mau, @nestjs/schematics, @nestjs/testing, oxlint, oxlint-tsgolint, prettier (+10 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (26): AdminScopesController, AuditLogsController, AuditLogsModule, AuditLogsService, RecordAuditInput, BatchesController, BatchesService, AuditLogQueryDto (+18 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (6): OptionalAuth(), Public(), PublicEventsController, PublicEventsService, AppController, AppService

### Community 7 - "Community 7"
Cohesion: 0.15
Nodes (12): A secret the task fixes, API keys, Bearer tokens you issue (secret of 32+ bytes), How it fits together, Mistakes, @nestjs/authentication recipes, Password sign-in, Production (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (12): Bootstrap options that change HTTP behaviour, Ending streams on revocation, Errors, HTTP details, Ids that aren't numbers, Lists, Reading the request, Request IDs (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (12): A secret the task fixes, API keys, Bearer tokens you issue (secret of 32+ bytes), How it fits together, Mistakes, @nestjs/authentication recipes, Password sign-in, Production (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.15
Nodes (12): Bootstrap options that change HTTP behaviour, Ending streams on revocation, Errors, HTTP details, Ids that aren't numbers, Lists, Reading the request, Request IDs (+4 more)

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (10): 401 or 403, Another authentication, Errors and events, @nestjs/authorization recipes, Policies, Production, Record checks in services, Register (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.18
Nodes (10): Code style, Configuration, Errors and logs, Growing, Modules and features, Performance, Structure: where code goes, how to organize modules, what to avoid, Testing and change (+2 more)

### Community 13 - "Community 13"
Cohesion: 0.18
Nodes (10): 401 or 403, Another authentication, Errors and events, @nestjs/authorization recipes, Policies, Production, Record checks in services, Register (+2 more)

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (10): Code style, Configuration, Errors and logs, Growing, Modules and features, Performance, Structure: where code goes, how to organize modules, what to avoid, Testing and change (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.18
Nodes (10): Compile and run the project, Deployment, Description, License, Observability, Project setup, Resources, Run tests (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.20
Nodes (9): A repository: owner-scoped queries, cursor paging, 409s, Data recipes, Drizzle, Registration, with migrations at startup, Rules for both, Schema and relations, Testing, Transactions (+1 more)

### Community 17 - "Community 17"
Cohesion: 0.20
Nodes (9): Adding a feature to a NestJS app, Before you finish, Cross-cutting HTTP concerns, Routes and responses that surprise, Server-Sent Events, Status codes and errors, The shape of a feature, Validate every request body (+1 more)

### Community 18 - "Community 18"
Cohesion: 0.20
Nodes (9): Health and readiness, main.ts, Observe, OpenAPI, Persisted background work, Production recipes, Rate limiting, per user, Root module (+1 more)

### Community 19 - "Community 19"
Cohesion: 0.20
Nodes (9): After a risky change: write down what production must keep doing, Configuration and secrets, Health and readiness, Logs, Observability: NestJS Observe, OpenAPI, Production setup for a NestJS app, Rate limiting (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.20
Nodes (9): A repository: owner-scoped queries, cursor paging, 409s, Data recipes, Drizzle, Registration, with migrations at startup, Rules for both, Schema and relations, Testing, Transactions (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.20
Nodes (9): Adding a feature to a NestJS app, Before you finish, Cross-cutting HTTP concerns, Routes and responses that surprise, Server-Sent Events, Status codes and errors, The shape of a feature, Validate every request body (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.20
Nodes (9): Health and readiness, main.ts, Observe, OpenAPI, Persisted background work, Production recipes, Rate limiting, per user, Root module (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.20
Nodes (9): After a risky change: write down what production must keep doing, Configuration and secrets, Health and readiness, Logs, Observability: NestJS Observe, OpenAPI, Production setup for a NestJS app, Rate limiting (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.22
Nodes (8): Circular dependencies, Dynamic modules, `import type` and dependency injection, Modules, providers and scopes, One instance per module that lists it, Scopes, Startup work, Tokens for things that aren't classes

### Community 25 - "Community 25"
Cohesion: 0.22
Nodes (8): Circular dependencies, Dynamic modules, `import type` and dependency injection, Modules, providers and scopes, One instance per module that lists it, Scopes, Startup work, Tokens for things that aren't classes

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (13): App, appConfig, routes, adminAuthGuard(), superAdminGuard(), authInterceptor(), AdminLoginComponent, AdminLoginRequest (+5 more)

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (7): A unit test with the container, Databases, End to end, Policies and services with the real authorization, Replacing a global guard, Server-Sent Events, Testing recipes

### Community 28 - "Community 28"
Cohesion: 0.25
Nodes (7): A unit test with the container, Databases, End to end, Policies and services with the real authorization, Replacing a global guard, Server-Sent Events, Testing recipes

### Community 29 - "Community 29"
Cohesion: 0.25
Nodes (7): Additional Resources, Building, Code scaffolding, Development server, Frontend, Running end-to-end tests, Running unit tests

### Community 30 - "Community 30"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 31 - "Community 31"
Cohesion: 0.33
Nodes (5): Layout and module system, Mistakes that pass tests, NestJS, Other skills in this package, Start a project

### Community 32 - "Community 32"
Cohesion: 0.33
Nodes (5): Pick the level, Rules that save debugging time, Runner, Testing a NestJS app, When tests fail to start

### Community 33 - "Community 33"
Cohesion: 0.33
Nodes (5): Layout and module system, Mistakes that pass tests, NestJS, Other skills in this package, Start a project

### Community 34 - "Community 34"
Cohesion: 0.33
Nodes (5): Pick the level, Rules that save debugging time, Runner, Testing a NestJS app, When tests fail to start

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 36 - "Community 36"
Cohesion: 0.33
Nodes (5): compilerOptions, rootDir, exclude, extends, include

### Community 37 - "Community 37"
Cohesion: 0.40
Nodes (4): Drizzle, Persistence in a NestJS app, Rules, TypeORM

### Community 38 - "Community 38"
Cohesion: 0.40
Nodes (4): Drizzle, Persistence in a NestJS app, Rules, TypeORM

### Community 40 - "Community 40"
Cohesion: 0.50
Nodes (3): Authentication and authorization in NestJS, Pick the setup, Rules that matter

### Community 41 - "Community 41"
Cohesion: 0.50
Nodes (3): class-validator DTOs, Schemas (Zod shown), Validation in Nest 12

### Community 42 - "Community 42"
Cohesion: 0.50
Nodes (3): Authentication and authorization in NestJS, Pick the setup, Rules that matter

### Community 43 - "Community 43"
Cohesion: 0.50
Nodes (3): class-validator DTOs, Schemas (Zod shown), Validation in Nest 12

### Community 55 - "Community 55"
Cohesion: 0.12
Nodes (8): Roles(), ADMIN_ASSIGNABLE_ROLES, CreateAdminUserDto, UpdateUserStatusDto, UserResponseDto, RoleCode, UsersController, UsersService

### Community 56 - "Community 56"
Cohesion: 0.12
Nodes (16): CreateParticipantDto, ParticipantQueryDto, CreateParticipantResultDto, ParticipantProfileDto, ParticipantResponseDto, ResetParticipantPinResultDto, ResetParticipantPinDto, UpdateParticipantDto (+8 more)

### Community 57 - "Community 57"
Cohesion: 0.22
Nodes (5): CurrentUser, UpsertPlatformSettingDto, PlatformSettingEntity, PlatformSettingsController, PlatformSettingsService

### Community 58 - "Community 58"
Cohesion: 0.19
Nodes (7): ALLOWED_MIME_EXTENSIONS, LocalStorageProvider, STORAGE_PROVIDER, StorageProvider, StorageUploadInput, StoredObject, StorageModule

### Community 59 - "Community 59"
Cohesion: 0.12
Nodes (17): dependencies, bcryptjs, class-transformer, class-validator, dotenv, mysql2, @nestjs/common, @nestjs/config (+9 more)

### Community 60 - "Community 60"
Cohesion: 0.12
Nodes (16): 5.10 Parking and arrival, 5.11 Activities, 5.12 Emergency center, 5.13 Announcements, 5.14 Notifications, 5.15 Participant profile / My Schedule, 5.1 Navigation, 5.2 Home (+8 more)

### Community 61 - "Community 61"
Cohesion: 0.14
Nodes (13): 13. Suggested Technical Direction, 15. Required Test Scenarios, 16. Organizer Content and Asset Checklist, 17. Definition of Done, 18. Initial Prompt to Antigravity, 1.1 Critical product model, 1.2 Critical access and home-page display rules, 1. Instructions for Antigravity (+5 more)

### Community 62 - "Community 62"
Cohesion: 0.26
Nodes (6): ContentResolutionModule, ContentResolutionService, ResolvedContentResult, ScopedContentItem, ScopeResolutionContext, ContentScope

### Community 63 - "Community 63"
Cohesion: 0.18
Nodes (11): 6.10 Audit log, 6.1 Dashboard, 6.2 Batch management, 6.3 Sub-batch management, 6.4 Active display management, 6.5 Participant management, 6.6 Agenda management, 6.7 Factory route management (+3 more)

### Community 64 - "Community 64"
Cohesion: 0.20
Nodes (10): 7.1 Core entities, 7.2 Scoped content entities, 7.3 Data integrity, 7. Data Model Guidance, `admin_scopes`, `batches`, `participant_assignments`, `participants` (+2 more)

### Community 65 - "Community 65"
Cohesion: 0.25
Nodes (8): 14. Antigravity Implementation Plan, Phase 0 – Repository discovery (mandatory), Phase 1 – Domain foundation, Phase 2 – Participant assignment, Phase 3 – Public browsing, Phase 4 – Event content, Phase 5 – Admin CMS, Phase 6 – Quality and release preparation

### Community 66 - "Community 66"
Cohesion: 0.25
Nodes (7): author, description, license, name, private, type, version

### Community 67 - "Community 67"
Cohesion: 0.33
Nodes (6): 11. Acceptance Criteria, Access and active display, Content separation/reuse, Multi-batch and sub-batch, Participants/security, Public experience

### Community 68 - "Community 68"
Cohesion: 0.40
Nodes (5): 2.1 Vision, 2.2 Objectives, 2.3 Primary users, 2.4 Product principles, 2. Product Overview

### Community 69 - "Community 69"
Cohesion: 0.40
Nodes (5): 4.1 Roles, 4.2 Visibility matrix, 4.3 Participant assignment rules, 4.4 Active display rules, 4. Roles, Permissions, and Visibility

### Community 70 - "Community 70"
Cohesion: 0.40
Nodes (5): 8.1 Public, 8.2 Participant, 8.3 Admin, 8.4 API validation, 8. API Requirements

### Community 71 - "Community 71"
Cohesion: 0.40
Nodes (5): 9.1 Visual direction, 9.2 Important labels, 9.3 Suggested Home layout, 9.4 Accessibility, 9. UI/UX Requirements

### Community 72 - "Community 72"
Cohesion: 0.50
Nodes (4): 10. PWA, Offline, Security, and Reliability, Non-functional requirements, PWA/offline, Security/privacy

### Community 73 - "Community 73"
Cohesion: 0.50
Nodes (4): 12. MVP Scope, Out of scope unless separately approved, P0 – First usable release, P1 – Recommended next phase

### Community 76 - "Community 76"
Cohesion: 0.07
Nodes (3): AdminBatchesComponent, AdminContentComponent, nullIfBlank()

### Community 77 - "Community 77"
Cohesion: 0.06
Nodes (13): AdminAssignment, AdminInformationPage, AdminMediaAsset, AdminParkingInfo, AssignParticipantPayload, AuditLogEntry, CreateInformationPagePayload, CreateParkingPayload (+5 more)

### Community 78 - "Community 78"
Cohesion: 0.11
Nodes (23): CONTENT_SECTIONS, ContentSection, EmptyStateComponent, PublicHomeShellComponent, AppIconComponent, AppIconName, AdminNavLink, AdminShellComponent (+15 more)

### Community 79 - "Community 79"
Cohesion: 0.09
Nodes (20): environment, AdminAnnouncement, AdminFactoryRouteStop, AnnouncementScope, AssignmentStatus, CreateAnnouncementPayload, CreateFactoryRouteStopPayload, CreateParticipantPayload (+12 more)

### Community 80 - "Community 80"
Cohesion: 0.17
Nodes (14): AdminScopesService, PermittedScopeFilters, GrantAdminScopeDto, AdminScopeEntity, BatchEntity, SubBatchEntity, PublishStatus, ADMIN_SCOPE_RESOLVER (+6 more)

### Community 81 - "Community 81"
Cohesion: 0.15
Nodes (11): AdminScopesModule, AuthModule, BatchesModule, HttpExceptionFilter, JwtAuthGuard, RolesGuard, PlatformSettingsModule, PublicModule (+3 more)

### Community 82 - "Community 82"
Cohesion: 0.24
Nodes (6): RoleEntity, UserEntity, UserRoleEntity, RolesController, RolesModule, RolesService

### Community 83 - "Community 83"
Cohesion: 0.20
Nodes (7): AuthController, AuthLoginResponse, AuthService, AuthenticatedRequest, AdminLoginDto, JwtTokenPayload, AuthSubjectType

### Community 84 - "Community 84"
Cohesion: 0.14
Nodes (7): AppDataSource, buildDatabaseOptions(), REGISTERED_ENTITIES, REGISTERED_MIGRATIONS, InitialAuthAndRoles1732770000000, CreateDomainFoundation1732780000000, CreateParticipantsAndAssignments1732790000000

### Community 85 - "Community 85"
Cohesion: 0.14
Nodes (3): AdminParticipant, UpdateParticipantPayload, AdminParticipantsComponent

### Community 86 - "Community 86"
Cohesion: 0.13
Nodes (7): AdminActivity, AdminAgendaItem, CreateActivityPayload, CreateAgendaPayload, ScopedContentQuery, UpdateActivityPayload, UpdateAgendaPayload

### Community 87 - "Community 87"
Cohesion: 0.31
Nodes (8): _format_findings(), _git_snapshot(), Reusable Antigravity Dynamic Workflow for ADM Family Visit (familykep).  Impleme, _repo_root(), _run_git(), int, Path, str

### Community 88 - "Community 88"
Cohesion: 0.20
Nodes (3): AdminFactoryRoute, CreateFactoryRoutePayload, UpdateFactoryRoutePayload

### Community 89 - "Community 89"
Cohesion: 0.25
Nodes (3): AdminEmergencyContact, CreateEmergencyContactPayload, UpdateEmergencyContactPayload

### Community 91 - "Community 91"
Cohesion: 0.29
Nodes (6): 1. Mandatory Development Workflow Rule (Full Automatic), 2. AI Team Roles & Strict Ownership, 3. Non-Negotiable Safety & Integrity Guardrails, 4. Modular Project Rules, AGENTS.md — ADM Family Visit AI Software Development Team, Iterative Review Gate

### Community 92 - "Community 92"
Cohesion: 0.29
Nodes (3): AdminPreparationItem, CreatePreparationPayload, UpdatePreparationPayload

### Community 95 - "Community 95"
Cohesion: 0.40
Nodes (4): Backend (`backend/` — NestJS 12 ESM + TypeORM + MySQL 8), Coding Standards (`ADM Family Visit`), Frontend (`frontend/` — Angular 22.3 + Tailwind CSS v4 + `@angular/cdk`), Runtime & Package Management

### Community 96 - "Community 96"
Cohesion: 0.40
Nodes (4): Mandatory Release / Done Gate, Test Placement & Conventions, Testing & Quality Policy (`ADM Family Visit`), Verified Commands (Run with Node `v24.15.0` on `PATH`)

### Community 97 - "Community 97"
Cohesion: 0.50
Nodes (3): Multi-Turn Re-Verification, Required Finding Format, Strict Independence & Read-Only Rules

### Community 98 - "Community 98"
Cohesion: 0.50
Nodes (3): Iterative Workflow Behavior, Mandatory Preconditions & Standards, Role & Boundaries

### Community 99 - "Community 99"
Cohesion: 0.50
Nodes (3): Failure Reporting Standard, Strict Independence & Source-Code Read-Only Rules, Verification Playbook

### Community 100 - "Community 100"
Cohesion: 0.50
Nodes (3): Audit Checklist, Required Finding Format, Strict Independence & Read-Only Rules

### Community 101 - "Community 101"
Cohesion: 0.50
Nodes (3): Architecture & Domain Invariants (`ADM Family Visit`), Multi-Batch & Multi-Sub-batch Core Rules, Repository Structure

## Knowledge Gaps
- **491 isolated node(s):** `Strict Independence & Read-Only Rules`, `Required Finding Format`, `Multi-Turn Re-Verification`, `Role & Boundaries`, `Mandatory Preconditions & Standards` (+486 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AuthenticatedUser` connect `Community 5` to `Community 80`, `Community 83`, `Community 55`, `Community 56`, `Community 57`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Why does `AdminApiService` connect `Community 77` to `Community 78`, `Community 79`, `Community 85`, `Community 86`, `Community 88`, `Community 89`, `Community 92`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `AdminContentComponent` connect `Community 76` to `Community 77`, `Community 78`, `Community 79`, `Community 88`, `Community 89`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **What connects `Strict Independence & Read-Only Rules`, `Required Finding Format`, `Multi-Turn Re-Verification` to the rest of the system?**
  _492 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05121951219512195 - nodes in this community are weakly interconnected._