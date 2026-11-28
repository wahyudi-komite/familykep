---
trigger: always_on
---

# Coding Standards (`ADM Family Visit`)

## Runtime & Package Management
- **Node.js Version:** `.nvmrc` specifies `24.15.0`. Angular CLI `22.3.0` requires Node `>=24.15.0`.
  - On Windows PowerShell 5.1, prepend `C:\Users\wahyudi.komite\AppData\Roaming\nvm\v24.15.0` to `$env:PATH`.
  - Never use `&&` in PowerShell 5.1 commands; chain with `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE };`.
- **Package Manager:** `npm` (`npm@11.12.1` declared in `frontend/package.json`). Use `npm --prefix backend ...` and `npm --prefix frontend ...` from the repo root.

## Backend (`backend/` — NestJS 12 ESM + TypeORM + MySQL 8)
- **TypeScript & ESM:** `module: "nodenext"`, `moduleResolution: "nodenext"`, `strict: true`, `strictPropertyInitialization: false`, `target: "ES2023"` (`backend/tsconfig.json`).
  - Relative imports **must** end in `.js` (e.g., `import { BatchEntity } from './entities/batch.entity.js'`).
  - Never use `__dirname` / `__filename`; use `import.meta.dirname`.
- **Linting & Formatting:**
  - `oxlint --type-aware src/ test/` with `"typescript/no-floating-promises": "error"` (`backend/.oxlintrc.json`). Always `await` or explicitly `void` floating promises.
  - Prettier (`backend/.prettierrc`): `singleQuote: true`, `trailingComma: "all"`.
- **DTOs & Validation:**
  - Global `ValidationPipe` runs with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
  - Scoped `PATCH` DTOs MUST omit immutable scope keys (`OmitType(..., ['scopeType', 'batchId', 'subBatchId'])`) so clients cannot move records across scopes by stealth.
- **Database Migrations:**
  - Never use `synchronize: true` outside explicit tests; every schema change requires a migration in `backend/src/database/migrations/`.

## Frontend (`frontend/` — Angular 22.3 + Tailwind CSS v4 + `@angular/cdk`)
- **Angular Style:** Standalone components, Signals (`signal`, `computed`, `effect`), signal inputs (`input()`, `input.required<T>()`), `@if` / `@for` / `@switch` control flow, and `loadComponent` lazy routing in `frontend/src/app/app.routes.ts`.
- **Compiler Strictness (`frontend/tsconfig.json`):** `noImplicitOverride`, `noPropertyAccessFromIndexSignature` (access index-signature maps with bracket syntax `obj['key']`), `noImplicitReturns`, `noFallthroughCasesInSwitch`, `strictInjectionParameters`, `strictInputAccessModifiers`.
- **UI Library Policy:**
  - Use **100% MIT Tailwind CSS v4 + `@angular/cdk` + custom `AppIconComponent`**.
  - **NEVER** install or import PrimeNG / `@primeuix/*` / `primeicons` (removed due to commercial UI license warning), and never downgrade Angular.
- **Form Payload Hygiene:** Convert blank optional strings (`""`) to `null` (via `nullIfBlank`) before POST/PATCH to optional `@IsUUID()`, `@IsEmail()`, `@IsDateString()`, or `@Matches(TIME_PATTERN)` fields, and never include `scopeType`/`batchId`/`subBatchId` in scoped PATCH bodies.
- **Mobile-First Accessibility:** Interactive buttons/links must maintain `>= 40px`–`44px` touch targets, explicit loading/empty/error states, and zero duplicated helper logic across components.
- **Formatting (`frontend/.prettierrc`):** `printWidth: 100`, `singleQuote: true`, Angular HTML parser.
