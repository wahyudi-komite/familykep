# ADM Family Visit — Deployment, Backup, Rollback & Organizer UAT Runbook

This runbook documents production deployment, operational verification, backup/restore, rollback, and Organizer User Acceptance Testing (UAT) for the **ADM Family Visit** platform (`familykep`), aligned with `ADM_Family_Visit_PRD_Antigravity_v2.md` (§13, §14 Phase 6, §15, §16, §17).

> **Operational Integrity Guardrail:** Never store real credentials or `.env` files in source control, never run destructive migrations against production databases without an approved backup, and never publish fabricated ADM branding, factory routes, safety procedures, parking directions, or emergency phone numbers.

---

## 1. Deployment Topology

| Layer | Technology | Hosting Target | Notes |
|---|---|---|---|
| **Frontend SPA** | Angular 22.3 Standalone + Tailwind CSS v4 + `@angular/cdk` | **Cloudflare Pages** | Built from `frontend/` into `frontend/dist/frontend/browser/` (`< 500 kB` initial bundle) |
| **Backend API** | NestJS 12 ESM + TypeORM | **Ubuntu VPS + Nginx + systemd** | Global prefix `/api/v1`; security headers enforced in `backend/src/main.ts` |
| **Database** | MySQL 8 (`utf8mb4`, UTC storage, `Asia/Jakarta` display default) | **Ubuntu VPS MySQL 8** | Managed exclusively via TypeORM migrations (`synchronize: false`) |
| **Media Assets (P0)** | `LocalStorageProvider` (`STORAGE_DRIVER=local`) | **VPS local disk (`/uploads`)** | Abstracted behind `STORAGE_PROVIDER` for future Cloudflare R2 migration |

---

## 2. Frontend Deployment (Cloudflare Pages)

### 2.1 Build Configuration
- **Root directory:** `frontend`
- **Node.js version:** `24.15.0` (matches `.nvmrc`; set `NODE_VERSION=24.15.0` in Cloudflare Pages build environment variables)
- **Build command:**
  ```bash
  npm ci && npm run build
  ```
- **Build output directory:** `dist/frontend/browser`
- **Bundle budget check:** Verify `ng build` exits with 0 errors/warnings and initial bundle remains under `500 kB`.

### 2.2 SPA Routing & Security Headers
`frontend/angular.json` copies all files from `frontend/public/` into `dist/frontend/browser/`:
- `frontend/public/_redirects`:
  ```text
  /* /index.html 200
  ```
  Ensures deep links (`/batches/:id`, `/sub-batches/:id`, `/me`, `/admin/*`) resolve to `index.html`.
- `frontend/public/_headers`:
  Configures `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-XSS-Protection: 0`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains` for `/*`.

### 2.3 Frontend-to-Backend Routing
- `frontend/src/environments/environment.ts` defaults to `apiBaseUrl: '/api/v1'`.
- **Option A (Recommended — Same Domain):** Place Cloudflare/Nginx routing in front of the domain so `/api/v1/*` and `/uploads/*` proxy to the Ubuntu VPS backend while static SPA routes serve from Cloudflare Pages.
- **Option B (Separate API Subdomain):** Update `environment.ts` (`apiBaseUrl: 'https://api.<domain>/api/v1'`) before building and include the Cloudflare Pages origin (`https://<site>.pages.dev` / custom domain) in backend `CORS_ORIGINS`.

---

## 3. Backend Deployment (Ubuntu VPS + Nginx + systemd + MySQL 8)

### 3.1 Server Prerequisites
- Ubuntu 22.04/24.04 LTS with dedicated non-root service user (e.g., `familykep`)
- Node.js `v24.15.0`
- MySQL 8 (`utf8mb4_unicode_ci` database, dedicated least-privilege DB user)
- Nginx + Certbot (HTTPS/TLS mandatory in production)

### 3.2 Non-Secret Environment Variables Checklist

Create `/etc/adm-family-visit/backend.env` (`chmod 600`, owned by the service user, never committed to git). Reference `backend/.env.example`:

| Variable | Required in Prod | Example / Format (Non-Secret) | Notes |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Disables Swagger (`/api/docs`), enables HSTS, enforces `JWT_SECRET` startup guard |
| `APP_PORT` | Yes | `3000` | Local loopback port behind Nginx |
| `CORS_ORIGINS` | Yes | `https://visit.example.com` | Comma-separated allowed frontend origins |
| `DEFAULT_TIMEZONE` | Yes | `Asia/Jakarta` | Default display timezone |
| `DB_HOST` | Yes | `127.0.0.1` | MySQL 8 host |
| `DB_PORT` | Yes | `3306` | MySQL 8 port |
| `DB_USERNAME` | Yes | `familykep_app` | Least-privilege MySQL user (no `SUPER` needed at runtime) |
| `DB_PASSWORD` | Yes | `<vault-managed-secret>` | Stored only in `/etc/adm-family-visit/backend.env` |
| `DB_NAME` | Yes | `familykep` | Target MySQL 8 database |
| `JWT_SECRET` | Yes | `<random-64-char-hex-secret>` | **Startup guard fails fast** if missing, `< 43` chars (256-bit base64url), `< 16` distinct chars, or containing weak/placeholder markers (`change_me`, `dev-only`, `placeholder`, `secret`, `password`, etc.) |
| `JWT_EXPIRES_IN` | Yes | `8h` | JWT lifetime |
| `STORAGE_DRIVER` | Yes | `local` | P0 local filesystem driver |
| `STORAGE_LOCAL_PATH` | Yes | `/var/lib/adm-family-visit/uploads` | Persistent directory outside release artifact directory |
| `STORAGE_PUBLIC_BASE_URL` | Yes | `https://visit.example.com/uploads` | Public base URL returned in media metadata |
| `SEED_SUPER_ADMIN_*` | Bootstrap only | `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD`, `SEED_SUPER_ADMIN_NAME` | Used once for `npm run seed:admin`, then rotate/remove from runtime `.env` |

### 3.3 Build, Database Migration & Initial Admin Seed

Run from `/opt/adm-family-visit/backend` as the deployment user with Node `24.15.0`:

```bash
npm ci --omit=dev
# Or during CI/build step with devDependencies installed:
npm ci && npm run build

# Verify pending migrations, then apply:
npm run migration:show
npm run migration:run

# Initial bootstrap ONLY (when no SUPER_ADMIN exists yet):
npm run seed:admin
```

After initial bootstrap, remove `SEED_SUPER_ADMIN_PASSWORD` from the runtime environment file and verify the Super Admin account logs in and changes its password if needed.

### 3.4 `systemd` Service Unit (`/etc/systemd/system/adm-family-visit-api.service`)

```ini
[Unit]
Description=ADM Family Visit NestJS API
After=network.target mysql.service

[Service]
Type=simple
User=familykep
Group=familykep
WorkingDirectory=/opt/adm-family-visit/backend
EnvironmentFile=/etc/adm-family-visit/backend.env
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/adm-family-visit/uploads

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now adm-family-visit-api
sudo systemctl status adm-family-visit-api
```

### 3.5 Nginx Reverse Proxy Configuration

Configure TLS termination via Certbot and proxy `/api/v1/` and `/uploads/` to `http://127.0.0.1:3000`:

```nginx
server {
    listen 443 ssl http2;
    server_name api.example.com;

    ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

    server_tokens off;
    client_max_body_size 15M;

    location /api/v1/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Express static /uploads enforces dotfiles: deny, index: false, nosniff, and sandbox CSP
    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3.6 Post-Deploy Health & Readiness Verification

```bash
# Liveness check (expected HTTP 200, timezone: Asia/Jakarta)
curl -fsS https://api.example.com/api/v1/health

# Readiness check (executes SELECT 1 on MySQL 8; expected HTTP 200 {"database":"up"} or HTTP 503 without secret leakage)
curl -fsS https://api.example.com/api/v1/health/ready

# Verify Express X-Powered-By is absent and defensive security headers are present
curl -sI https://api.example.com/api/v1/health
```

---

## 4. Backup & Restore Procedures

### 4.1 Database Backup (`mysqldump`)

Take a consistent snapshot before every release/migration and via daily cron:

```bash
BACKUP_DIR=/var/backups/adm-family-visit
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUP_DIR"

mysqldump \
  --single-transaction \
  --routines \
  --triggers \
  --hex-blob \
  -h 127.0.0.1 \
  -u familykep_backup \
  -p \
  familykep | gzip > "${BACKUP_DIR}/familykep-${STAMP}.sql.gz"
```

### 4.2 Media Assets Backup (`/uploads`)

```bash
tar -czf "${BACKUP_DIR}/uploads-${STAMP}.tar.gz" -C /var/lib/adm-family-visit uploads
```

### 4.3 Restore Procedure

```bash
# 1. Stop API writes
sudo systemctl stop adm-family-visit-api

# 2. Restore MySQL 8 snapshot
gunzip -c "${BACKUP_DIR}/familykep-${STAMP}.sql.gz" | mysql -h 127.0.0.1 -u familykep_admin -p familykep

# 3. Restore /uploads assets
tar -xzf "${BACKUP_DIR}/uploads-${STAMP}.tar.gz" -C /var/lib/adm-family-visit

# 4. Restart API and verify readiness
sudo systemctl start adm-family-visit-api
curl -fsS http://127.0.0.1:3000/api/v1/health/ready
```

---

## 5. Future Cloudflare R2 Migration Notes (`STORAGE_PROVIDER`)

`backend/src/storage/storage.module.ts` injects `STORAGE_PROVIDER` based on `STORAGE_DRIVER` (`local` in P0 via `LocalStorageProvider`). Business services (`MediaService`, `PublicContentService`) depend only on the `STORAGE_PROVIDER` interface (`backend/src/storage/storage.interface.ts`).

To migrate to Cloudflare R2 in a future release:
1. Implement `R2StorageProvider` using the S3-compatible R2 API and register it in `StorageModule` when `STORAGE_DRIVER=r2`.
2. Sync existing files from `STORAGE_LOCAL_PATH` (`/var/lib/adm-family-visit/uploads`) to the R2 bucket preserving object keys (`storageKey`).
3. Update `STORAGE_PUBLIC_BASE_URL` (and backfill `media_assets.public_url` if switching domains) via a verified migration script.
4. Set `STORAGE_DRIVER=r2` and R2 credentials in `/etc/adm-family-visit/backend.env`, restart `adm-family-visit-api`, and verify existing media URLs and new admin uploads.

---

## 6. Rollback Procedure

### 6.1 Frontend Rollback (Cloudflare Pages)
1. Open Cloudflare Dashboard → **Pages** → **Deployments**.
2. Locate the last known healthy production deployment and click **Rollback to this deployment**.
3. Verify SPA routes and API connectivity on the live URL.

### 6.2 Backend & Database Rollback (Ubuntu VPS)
1. Stop the backend service:
   ```bash
   sudo systemctl stop adm-family-visit-api
   ```
2. If the release included a schema migration and rollback does **not** require data restoration:
   ```bash
   cd /opt/adm-family-visit/backend
   npm run migration:revert
   ```
   If data changed or destructive effects occurred, restore the pre-release `mysqldump` snapshot and `/uploads` archive using Section 4.3 instead of `migration:revert`.
3. Switch `/opt/adm-family-visit/backend` symlink/directory back to the previous release artifact.
4. Start the service and confirm liveness + DB readiness:
   ```bash
   sudo systemctl start adm-family-visit-api
   curl -fsS http://127.0.0.1:3000/api/v1/health
   curl -fsS http://127.0.0.1:3000/api/v1/health/ready
   ```

---

## 7. Organizer UAT Checklist (Mapped to PRD §15 & §16)

### 7.1 Placeholder Honesty Gates & Zero Fabricated Content (Mandatory Sign-Off)

Before production launch, the Organizer & Engineering Lead MUST confirm:
- [ ] **No fabricated ADM branding:** Official ADM logo/brand assets are used only if supplied and approved by ADM organizers; otherwise placeholder text/badges remain intact.
- [ ] **No fabricated factory routes or maps:** Factory routes require `isVerified === true` (enforced by backend `FactoryRoutesService.updateStatus` -> HTTP 400 if unverified). Unconfirmed maps display `[Official route map to be provided]` / `[Peta rute pabrik resmi akan disediakan oleh panitia]`.
- [ ] **No fabricated safety rules, parking directions, or emergency numbers:** Emergency contacts require `isVerified === true` before publishing. Missing operational details display `[Awaiting organizer confirmation]` / `[Emergency contact to be confirmed]` / Indonesian placeholder notices.
- [ ] **On-site authority notice:** Emergency Center displays `"Instruksi resmi petugas di lokasi selalu menjadi acuan utama."`

### 7.2 PRD §15 Scenario Verification Checklist

| PRD §15 # | Scenario | UAT Verification Steps | Pass? |
|---|---|---|---|
| 1–2 | Batch 1 with 1A & 1B on different dates | Create `BATCH-01`, create `1A` and `1B` with different `eventDate` values, publish all | [ ] |
| 3 | Assign Participant A → 1A, Participant B → 1B | Create participants with Admin-issued 6-digit PINs; assign A→1A, B→1B | [ ] |
| 4–5 | Activate both 1A & 1B simultaneously | Toggle `isActive=true` & `showInActiveHome=true` on 1A & 1B; confirm Home shows both | [ ] |
| 6–7 | Cross-browsing + isolated `My Sub-batch` | Log in as A (sees `My Sub-batch = 1A`, can browse `1B`) and B (sees `My Sub-batch = 1B`, can browse `1A`) | [ ] |
| 8 | Independent rundowns per sub-batch | Configure different agendas for 1A and 1B; confirm zero cross-display | [ ] |
| 9 | Independent verified factory routes | Verify unverified route is blocked from publish (`400`); verify & publish distinct routes for 1A & 1B; confirm zero cross-display | [ ] |
| 10–12 | Batch 2 isolation | Create & publish `BATCH-02` with new concept/content; confirm no auto-inheritance from Batch 1 and Batch 1 stays unchanged | [ ] |
| 13–14 | Deactivate 1A while keeping 1B active | Set 1A `isActive=false` while `PUBLISHED`; confirm 1A leaves Home Active Events, stays in All Batches, and 1B remains on Home | [ ] |
| 15 | Draft content hidden inside Active sub-batch | Add `DRAFT` content inside Active+Published sub-batch (and/or Draft sub-batch under Active batch); confirm Draft items stay hidden publicly | [ ] |
| 16–17 | Guest access & participant PII privacy | Browse Home/All Batches/Sub-batches without login; confirm `/api/v1/me*` & `/api/v1/admin/*` return `401` and public JSON contains zero participant PII | [ ] |
| 18 | Event Admin scope enforcement | Grant Event Admin access to 1A only; confirm edits to 1B or Batch 2 fail with `403` | [ ] |
| 19 | Cross-batch assignment rejection | Attempt assigning participant to Batch 1 + Sub-batch 2A; confirm `400` rejection | [ ] |
| 20 | Archived batch visibility | Archive Batch 2 with `isPublicArchive=false` (hidden/`404`), then `isPublicArchive=true` (visible with `Archived` status label) | [ ] |

### 7.3 PRD §16 Organizer Content & Asset Sign-Off

Per active batch/sub-batch, organizer confirms approval (or explicit placeholder status) for:
- [ ] Official event name, description, and concept/theme
- [ ] Confirmed event dates, times (`Asia/Jakarta`), and venue
- [ ] Sub-batch identifiers and participant assignment roster (PINs distributed securely)
- [ ] Approved rundown/agenda
- [ ] Approved factory visit route, stops, and verified map/floor plan (`isVerified=true`)
- [ ] Approved visitor safety instructions & preparation checklist/dress code
- [ ] Approved parking and arrival information
- [ ] Activities and activity schedules
- [ ] Verified emergency contact details (`isVerified=true`)
- [ ] General visitor information, FAQs, announcements, media assets, and official brand usage guidance
