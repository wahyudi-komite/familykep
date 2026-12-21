# Authentication

This document describes the authentication layer ported from the Employee Day
2026 application into the ADM Family Visit backend/frontend.

## What was ported

| Employee Day 2026 concept | Family Visit implementation |
| --- | --- |
| Username + password login | `POST /api/v1/auth/login` |
| Access + refresh JWT cookies | `ed_token_data` / `ed_refresh_token` httpOnly cookies |
| Refresh rotation | `POST /api/v1/auth/refresh` |
| Current session | `GET /api/v1/auth/me` |
| Logout | `POST /api/v1/auth/logout` |
| First-login password change | `cpasswd` flag + `POST /api/v1/auth/change-password` |
| Role / permission model | `roles`, `permissions`, `role_permissions`, `users.role_id` |
| Global auth guard | `JwtAuthGuard` (supports cookie and Bearer token) |
| Permission decorator | `@RequirePermissions()` + `PermissionsGuard` |
| Password hashing | bcrypt 12 rounds over `salt + password` |
| Login throttling | 10 requests/minute per IP |
| Seed admin | `npm run seed:admin` |

Not ported because they depend on the Employee Day domain or WhatsApp gateway:

- Scanner accounts (`scans`, `/auth/scan-login`, `/auth/scan-refresh`).
- WhatsApp OTP forgot-password flow. Admins should reset credentials through the
  user-management endpoint or database seed instead.

## Endpoints

All routes are prefixed with `/api/v1`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | public | Validate credentials, set cookies, return the user |
| `POST` | `/auth/refresh` | public (refresh cookie) | Rotate access + refresh tokens |
| `GET` | `/auth/me` | access cookie/Bearer | Return the current user and permissions |
| `POST` | `/auth/logout` | public | Clear both auth cookies |
| `POST` | `/auth/change-password` | access cookie/Bearer | Change own password |
| `GET` | `/users` | `users.read` | List platform users (without secrets) |

### Login request

```json
{
  "username": "superadmin",
  "password": "ChangeMeSuperAdmin!123"
}
```

### Login response

```json
{
  "id": 1,
  "username": "superadmin",
  "name": "Super Admin",
  "role": { "id": 1, "name": "superadmin", "description": "..." },
  "permissions": ["users.read", "users.write", "roles.read", "roles.write"],
  "isActive": true,
  "cpasswd": 1,
  "lastLoginAt": "2026-12-08T08:43:10.452Z",
  "loginCount": 2,
  "subjectType": "USER"
}
```

`password` and `salt` are never returned (`select: false` + `@Exclude()`).

## Database

Migration: `backend/src/database/migrations/1733000000000-InitialAuth.ts`

```text
roles (id, name, description, timestamps)
permissions (id, name, description, timestamps)
role_permissions (role_id, permission_id)
users (
  id, username, name, password, salt, role_id,
  is_active, cpasswd, last_login_at, login_count, timestamps
)
```

Seeded roles:

- `superadmin` — every permission, bypasses permission checks.
- `admin` — `users.read`, `users.write`, `roles.read`, `profile.read`.
- `participant` — `profile.read`.

Seeded permissions:

- `users.read`, `users.write`
- `roles.read`, `roles.write`
- `settings.write`
- `profile.read`

## Environment

Copy `backend/.env.example` to `backend/.env` and fill in the values.

Required auth keys:

```dotenv
JWT_SECRET=<at least 32 random characters>
JWT_REFRESH_SECRET=<different, at least 32 random characters>
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=30d
JWT_COOKIE_NAME=ed_token_data
JWT_REFRESH_COOKIE_NAME=ed_refresh_token
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
SEED_ADMIN_USERNAME=superadmin
SEED_ADMIN_PASSWORD=ChangeMeSuperAdmin!123
SEED_ADMIN_NAME=Super Admin
```

`COOKIE_SECURE` is forced to `true` when `NODE_ENV=production`. The app refuses
to start when either JWT secret is missing, too short, or a placeholder value.

## Runbook

```powershell
cd backend
npm install
npm run migration:run
npm run seed:admin
npm run start:dev
```

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200`, then sign in with the seeded admin account. The
frontend uses `withCredentials` and stores only the public user profile in
`localStorage`; tokens remain in httpOnly cookies.

## Verification

Backend:

```powershell
npm run build
npm test
npm run test:e2e
npm run lint
```

Frontend:

```powershell
npm run build
npm test
```

Manual smoke test:

1. `POST /auth/login` returns `200` and two `Set-Cookie` headers with
   `HttpOnly; SameSite=Lax`.
2. `GET /auth/me` returns the same user without `password`/`salt`.
3. `GET /users` returns `200` for a user with `users.read`.
4. `POST /auth/refresh` rotates both cookies.
5. `POST /auth/logout` followed by `GET /auth/me` returns `401`.
6. `POST /auth/change-password` rejects a wrong current password and accepts a
   valid one; the old password then fails login.

## Security notes

- Access and refresh tokens are separate JWTs with separate secrets.
- Every login creates a server-side session (`auth_sessions`). The session id
  (`sid`) is embedded in both tokens and checked by `JwtAuthGuard` on every
  request, so revoking a session invalidates both tokens immediately.
- Refresh tokens are rotated on every refresh: the session stores the single
  current refresh token id (`jti`). Replaying a previously rotated refresh token
  is treated as token reuse and revokes the whole session.
- `POST /auth/logout` revokes the current session server-side before clearing
  cookies. Changing the password revokes every session for the user.
- The refresh cookie is scoped to `/api/v1/auth`; both cookies are `httpOnly`.
- Login and change-password are throttled; the global limiter is 100/minute.
- Credentials are compared in constant time via bcrypt, including a dummy hash
  when the account does not exist.
- `PermissionsGuard` only bypasses checks for the explicit `superadmin` role.
- `ValidationPipe` uses `whitelist`, `forbidNonWhitelisted`, and `transform`.
- Production startup fails when JWT secrets are missing or unsafe.
