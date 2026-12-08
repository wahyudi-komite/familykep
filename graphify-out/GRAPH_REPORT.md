# Graph Report - .  (2026-12-08)

## Corpus Check
- Corpus is ~8,791 words - fits in a single context window. You may not need a graph.

## Summary
- 431 nodes · 694 edges · 21 communities (19 shown, 2 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.76)
- Token cost: 2,600 input · 3,400 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Config & Database Bootstrap|Config & Database Bootstrap]]
- [[_COMMUNITY_Auth HTTP & Guards|Auth HTTP & Guards]]
- [[_COMMUNITY_Angular App & Auth Service|Angular App & Auth Service]]
- [[_COMMUNITY_Angular Bootstrap & Routes|Angular Bootstrap & Routes]]
- [[_COMMUNITY_Auth Docs & UI Views|Auth Docs & UI Views]]
- [[_COMMUNITY_Nest Auth Core Modules|Nest Auth Core Modules]]
- [[_COMMUNITY_Frontend Dependencies|Frontend Dependencies]]
- [[_COMMUNITY_Angular Build Config|Angular Build Config]]
- [[_COMMUNITY_Backend Package Scripts|Backend Package Scripts]]
- [[_COMMUNITY_Backend TS Config|Backend TS Config]]
- [[_COMMUNITY_Backend Dev Dependencies|Backend Dev Dependencies]]
- [[_COMMUNITY_Backend Runtime Dependencies|Backend Runtime Dependencies]]
- [[_COMMUNITY_Angular Workspace Settings|Angular Workspace Settings]]
- [[_COMMUNITY_Environment Validation|Environment Validation]]
- [[_COMMUNITY_Oxlint Rules|Oxlint Rules]]
- [[_COMMUNITY_TS Build Config|TS Build Config]]
- [[_COMMUNITY_Nest CLI Config|Nest CLI Config]]
- [[_COMMUNITY_Production Environment|Production Environment]]
- [[_COMMUNITY_Test Configuration|Test Configuration]]

## God Nodes (most connected - your core abstractions)
1. `UsersService` - 24 edges
2. `AuthService` - 22 edges
3. `UserEntity` - 20 edges
4. `compilerOptions` - 20 edges
5. `scripts` - 18 edges
6. `JwtAuthGuard` - 17 edges
7. `AuthService` - 15 edges
8. `PermissionsGuard` - 14 edges
9. `AuthenticatedUser` - 14 edges
10. `getAuthRuntimeConfig()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `AuthService` --semantically_similar_to--> `refreshInFlight$ (shared refresh dedupe)`  [INFERRED] [semantically similar]
  backend/src/auth/auth.service.ts → frontend/src/app/core/interceptors/auth.interceptor.ts
- `Home View (Authenticated Landing Page)` --semantically_similar_to--> `Frontend withCredentials + localStorage Profile Only`  [INFERRED] [semantically similar]
  frontend/src/app/home/home.component.html → docs/AUTHENTICATION.md
- `Home Session Metadata Panel` --shares_data_with--> `RBAC Model (roles, permissions, role_permissions, users.role_id)`  [INFERRED]
  frontend/src/app/home/home.component.html → docs/AUTHENTICATION.md
- `AuthService` --shares_data_with--> `AuthUser`  [EXTRACTED]
  backend/src/auth/auth.service.ts → frontend/src/app/core/models/auth.models.ts
- `AuthService` --references--> `Auth Models (AuthUser / AuthRole / LoginRequest / ChangePasswordRequest)`  [EXTRACTED]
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

## Communities (21 total, 2 thin omitted)

### Community 0 - "Config & Database Bootstrap"
Cohesion: 0.07
Nodes (24): AddUserTokenVersion Migration (1733000001000), App e2e Spec, ACCESS_SECRET, REFRESH_SECRET, AppDataSource, buildDatabaseOptions(), REGISTERED_ENTITIES, REGISTERED_MIGRATIONS (+16 more)

### Community 1 - "Auth HTTP & Guards"
Cohesion: 0.10
Nodes (19): AuthRuntimeConfig, getAccessTokenCookieOptions(), getAuthRuntimeConfig(), getClearCookieOptions(), getRefreshTokenCookieOptions(), parseDurationToMs(), AuthController, AuthModule (+11 more)

### Community 2 - "Angular App & Auth Service"
Cohesion: 0.09
Nodes (20): Angular Workspace Configuration, appConfig (Application Config), App Root Component, Application Routes, App Component Tests, AuthService, Auth Guards (authGuard / guestGuard / passwordChangeGuard / requirePasswordChangedGuard), authInterceptor (401 refresh-and-retry) (+12 more)

### Community 3 - "Angular Bootstrap & Routes"
Cohesion: 0.11
Nodes (13): App, appConfig, routes, environment, authGuard(), guestGuard(), requirePasswordChangedGuard(), authInterceptor() (+5 more)

### Community 4 - "Auth Docs & UI Views"
Cohesion: 0.11
Nodes (34): Angular App Shell (router-outlet), Authentication Layer (ADM Family Visit), bcrypt 12-Round Password Hashing (salt + password), POST /api/v1/auth/change-password, cpasswd First-Login Password Change Flag, Employee Day 2026 Application, Frontend withCredentials + localStorage Profile Only, InitialAuth Migration (1733000000000-InitialAuth.ts) (+26 more)

### Community 5 - "Nest Auth Core Modules"
Cohesion: 0.14
Nodes (27): App Controller, App Controller Spec, App Module (root), App Service, Cookie Option Builders, parseDurationToMs, Auth Runtime Config, Auth Controller (+19 more)

### Community 6 - "Frontend Dependencies"
Cohesion: 0.07
Nodes (27): dependencies, @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/router, rxjs (+19 more)

### Community 7 - "Angular Build Config"
Cohesion: 0.08
Nodes (27): build, serve, test, builder, configurations, defaultConfiguration, options, development (+19 more)

### Community 8 - "Backend Package Scripts"
Cohesion: 0.08
Nodes (25): author, description, license, name, private, scripts, build, deploy (+17 more)

### Community 9 - "Backend TS Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, incremental, isolatedModules (+12 more)

### Community 10 - "Backend Dev Dependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @nestjs/cli, @nestjs/mau, @nestjs/schematics, @nestjs/testing, oxlint, oxlint-tsgolint, prettier (+11 more)

### Community 11 - "Backend Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, bcryptjs, class-transformer, class-validator, cookie-parser, dotenv, mysql2, @nestjs/common (+10 more)

### Community 12 - "Angular Workspace Settings"
Cohesion: 0.13
Nodes (14): cli, packageManager, prefix, projectType, root, schematics, sourceRoot, newProjectRoot (+6 more)

### Community 13 - "Environment Validation"
Cohesion: 0.27
Nodes (11): findJwtSecretProblems(), isValidDuration(), isValidHttpUrl(), isValidPort(), NODE_ENVIRONMENTS, NodeEnvironment, readString(), SAME_SITE_VALUES (+3 more)

### Community 14 - "Oxlint Rules"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 15 - "TS Build Config"
Cohesion: 0.29
Nodes (6): compilerOptions, rootDir, exclude, extends, include, tsconfig.json (ESM nodenext, decorators)

### Community 16 - "Nest CLI Config"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

## Ambiguous Edges - Review These
- `Login DTO` → `AuthenticatedUser Interface`  [AMBIGUOUS]
  backend/src/auth/dto/login.dto.ts · relation: conceptually_related_to

## Knowledge Gaps
- **164 isolated node(s):** `$schema`, `typescript/no-explicit-any`, `typescript/no-floating-promises`, `node`, `$schema` (+159 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Login DTO` and `AuthenticatedUser Interface`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `JwtAuthGuard` connect `Nest Auth Core Modules` to `Auth HTTP & Guards`, `Angular App & Auth Service`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `UsersService` connect `Config & Database Bootstrap` to `Auth HTTP & Guards`, `Angular App & Auth Service`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `UsersService` (e.g. with `AddUserTokenVersion Migration (1733000001000)` and `PermissionEntity`) actually correct?**
  _`UsersService` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `typescript/no-explicit-any`, `typescript/no-floating-promises` to the rest of the system?**
  _164 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Config & Database Bootstrap` be split into smaller, more focused modules?**
  _Cohesion score 0.06954887218045112 - nodes in this community are weakly interconnected._
- **Should `Auth HTTP & Guards` be split into smaller, more focused modules?**
  _Cohesion score 0.09608843537414966 - nodes in this community are weakly interconnected._