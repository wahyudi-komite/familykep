# Graph Report - E:\Nest\2026\12. Desember 2026\familykep  (2026-12-08)

## Corpus Check
- Corpus is ~8,505 words - fits in a single context window. You may not need a graph.

## Summary
- 362 nodes · 531 edges · 23 communities (20 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.79)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Backend Auth Core|Backend Auth Core]]
- [[_COMMUNITY_Frontend App Bootstrap|Frontend App Bootstrap]]
- [[_COMMUNITY_Auth Tests and Database|Auth Tests and Database]]
- [[_COMMUNITY_Backend Bootstrap and Env Validation|Backend Bootstrap and Env Validation]]
- [[_COMMUNITY_Frontend Dependencies|Frontend Dependencies]]
- [[_COMMUNITY_Angular Build Configuration|Angular Build Configuration]]
- [[_COMMUNITY_Backend Auth Dependencies|Backend Auth Dependencies]]
- [[_COMMUNITY_TypeScript Compiler Options|TypeScript Compiler Options]]
- [[_COMMUNITY_Auth Concepts and Guards|Auth Concepts and Guards]]
- [[_COMMUNITY_Backend Dev Dependencies|Backend Dev Dependencies]]
- [[_COMMUNITY_Backend npm Scripts|Backend npm Scripts]]
- [[_COMMUNITY_Angular Project Configuration|Angular Project Configuration]]
- [[_COMMUNITY_Lint Configuration|Lint Configuration]]
- [[_COMMUNITY_Permission Decorators and Users API|Permission Decorators and Users API]]
- [[_COMMUNITY_Nest CLI Configuration|Nest CLI Configuration]]
- [[_COMMUNITY_TypeScript Build Configuration|TypeScript Build Configuration]]
- [[_COMMUNITY_Auth Runbook Docs|Auth Runbook Docs]]
- [[_COMMUNITY_Production Environment|Production Environment]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 20 edges
2. `scripts` - 18 edges
3. `UsersService` - 18 edges
4. `AuthService` - 15 edges
5. `AuthService` - 14 edges
6. `AuthenticatedUser` - 14 edges
7. `UserEntity` - 14 edges
8. `getAuthRuntimeConfig()` - 11 edges
9. `AuthController` - 9 edges
10. `validateEnvironment()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `ed_token_data / ed_refresh_token httpOnly Cookies` --references--> `getRefreshTokenCookieOptions()`  [EXTRACTED]
  docs/AUTHENTICATION.md → backend/src/auth/auth.config.ts
- `Role and Permission Model` --references--> `PermissionsGuard`  [EXTRACTED]
  docs/AUTHENTICATION.md → backend/src/auth/guards/permissions.guard.ts
- `JwtAuthGuard` --implements--> `Cookie-Based JWT Authentication`  [EXTRACTED]
  backend/src/auth/guards/jwt-auth.guard.ts → docs/AUTHENTICATION.md
- `guestGuard()` --conceptually_related_to--> `Login Page`  [INFERRED]
  frontend/src/app/core/guards/auth.guard.ts → frontend/src/app/login/login.component.html
- `Session Dashboard` --references--> `First-Login Password Change (cpasswd flag)`  [EXTRACTED]
  frontend/src/app/home/home.component.html → docs/AUTHENTICATION.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Login Issues httpOnly Access and Refresh Cookies** — auth_auth_controller_authcontroller_login, auth_auth_service_authservice_login, auth_auth_service_authservice_issuetokens, auth_auth_config_getauthtokencookieoptions, auth_auth_config_getrefreshtokencookieoptions, authentication_access_refresh_cookies [INFERRED 0.85]
- **Refresh Token Rotation Flow** — auth_auth_controller_authcontroller_refresh, auth_auth_service_authservice_refresh, auth_auth_service_authservice_issuetokens, authentication_refresh_rotation [EXTRACTED 1.00]
- **Frontend Session Lifecycle (login to dashboard to logout)** — login_component_submit, services_auth_service_authservice_login, services_auth_service_authservice_fetchme, home_component_session_dashboard, services_auth_service_authservice_logout [INFERRED 0.80]

## Communities (23 total, 3 thin omitted)

### Community 0 - "Backend Auth Core"
Cohesion: 0.10
Nodes (19): AuthRuntimeConfig, getAccessTokenCookieOptions(), getAuthRuntimeConfig(), getClearCookieOptions(), getRefreshTokenCookieOptions(), parseDurationToMs(), AuthController, AuthService (+11 more)

### Community 1 - "Frontend App Bootstrap"
Cohesion: 0.08
Nodes (15): App, appConfig, routes, environment, authGuard(), guestGuard(), HomeComponent, authInterceptor() (+7 more)

### Community 2 - "Auth Tests and Database"
Cohesion: 0.10
Nodes (12): ACCESS_SECRET, REFRESH_SECRET, Auth Database Schema (roles, permissions, role_permissions, users), AppDataSource, buildDatabaseOptions(), REGISTERED_ENTITIES, REGISTERED_MIGRATIONS, PermissionEntity (+4 more)

### Community 3 - "Backend Bootstrap and Env Validation"
Cohesion: 0.10
Nodes (18): AuthModule, findJwtSecretProblems(), isValidDuration(), isValidHttpUrl(), isValidPort(), NODE_ENVIRONMENTS, NodeEnvironment, readString() (+10 more)

### Community 4 - "Frontend Dependencies"
Cohesion: 0.07
Nodes (27): dependencies, @angular/common, @angular/compiler, @angular/core, @angular/forms, @angular/platform-browser, @angular/router, rxjs (+19 more)

### Community 5 - "Angular Build Configuration"
Cohesion: 0.08
Nodes (27): build, serve, test, builder, configurations, defaultConfiguration, options, development (+19 more)

### Community 6 - "Backend Auth Dependencies"
Cohesion: 0.08
Nodes (25): author, dependencies, bcryptjs, class-transformer, class-validator, cookie-parser, dotenv, mysql2 (+17 more)

### Community 7 - "TypeScript Compiler Options"
Cohesion: 0.10
Nodes (20): compilerOptions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, incremental, isolatedModules (+12 more)

### Community 8 - "Auth Concepts and Guards"
Cohesion: 0.12
Nodes (14): App Router Outlet, ed_token_data / ed_refresh_token httpOnly Cookies, Cookie-Based JWT Authentication, Authentication Layer Document, First-Login Password Change (cpasswd flag), Role and Permission Model, Seeded Permissions (users.read, roles.write, profile.read, ...), Seeded Roles (superadmin, admin, participant) (+6 more)

### Community 9 - "Backend Dev Dependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @nestjs/cli, @nestjs/mau, @nestjs/schematics, @nestjs/testing, oxlint, oxlint-tsgolint, prettier (+11 more)

### Community 10 - "Backend npm Scripts"
Cohesion: 0.11
Nodes (18): scripts, build, deploy, format, lint, migration:revert, migration:run, migration:show (+10 more)

### Community 11 - "Angular Project Configuration"
Cohesion: 0.13
Nodes (14): cli, packageManager, prefix, projectType, root, schematics, sourceRoot, newProjectRoot (+6 more)

### Community 12 - "Lint Configuration"
Cohesion: 0.29
Nodes (6): env, node, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 14 - "Nest CLI Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 15 - "TypeScript Build Configuration"
Cohesion: 0.33
Nodes (5): compilerOptions, rootDir, exclude, extends, include

## Knowledge Gaps
- **162 isolated node(s):** `$schema`, `typescript/no-explicit-any`, `typescript/no-floating-promises`, `node`, `$schema` (+157 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Cookie-Based JWT Authentication` connect `Auth Concepts and Guards` to `Backend Auth Core`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Why does `Session Dashboard` connect `Auth Concepts and Guards` to `Frontend App Bootstrap`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Why does `JwtAuthGuard` connect `Auth Concepts and Guards` to `Backend Auth Core`, `Backend Bootstrap and Env Validation`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **What connects `$schema`, `typescript/no-explicit-any`, `typescript/no-floating-promises` to the rest of the system?**
  _162 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backend Auth Core` be split into smaller, more focused modules?**
  _Cohesion score 0.10048309178743961 - nodes in this community are weakly interconnected._
- **Should `Frontend App Bootstrap` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Should `Auth Tests and Database` be split into smaller, more focused modules?**
  _Cohesion score 0.09747899159663866 - nodes in this community are weakly interconnected._