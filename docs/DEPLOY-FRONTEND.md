# Deployment Frontend — Cloudflare Pages

Frontend Angular dibangun di GitHub Actions lalu **hanya hasil build** yang dikirim ke
Cloudflare Pages. Cloudflare tidak membangun dari source, dan tidak ada server yang
menyimpan `node_modules`.

| Environment | Branch   | Pages project  | Domain                | API base URL                                |
| ----------- | -------- | -------------- | --------------------- | ------------------------------------------- |
| Production  | `master` | `familykep`    | `familykep.my.id`     | `https://api.familykep.my.id/api/v1`        |
| Development | `dev`    | `familykep-dev`| `dev.familykep.my.id` | `https://dev-api.familykep.my.id/api/v1`    |

Konfigurasi API ada di `src/environments/`:

| File                          | Dipakai oleh                        | Nilai                                      |
| ----------------------------- | ----------------------------------- | ------------------------------------------ |
| `environment.ts`              | `ng serve` (lokal)                  | `http://localhost:3000/api/v1`             |
| `environment.production.ts`   | `ng build --configuration production` | `https://api.familykep.my.id/api/v1`     |
| `environment.staging.ts`      | `ng build --configuration staging`  | `https://dev-api.familykep.my.id/api/v1`   |

`staging` adalah nama konfigurasi Angular untuk deployment **development**; pemetaan
file replacement-nya ada di `angular.json`.

---

## 1. Alur

```
push ke dev/master (frontend/**)
  └── job build
        ├── npm ci
        ├── npm test (Vitest + jsdom, tanpa browser)
        ├── ng build --configuration production → artifact frontend-production
        └── ng build --configuration staging    → artifact frontend-development
  └── job deploy (sesuai branch)
        └── wrangler pages deploy dist --project-name=<project>
```

Deploy hanya jalan bila ada perubahan di `frontend/**` atau file workflow-nya.

---

## 2. Prasyarat: zona di Cloudflare

Custom domain Pages (`familykep.my.id`, `dev.familykep.my.id`) hanya bisa dipasang
bila zona `familykep.my.id` ada di akun Cloudflare. Saat ini nameserver domain masih
`ns1/ns2.jagoanhosting.com`.

1. Cloudflare Dashboard → **Add a site** → `familykep.my.id` (Free).
2. Cloudflare menampilkan dua nameserver baru, mis. `xxx.ns.cloudflare.com`.
3. Ubah nameserver domain di registrar/panel Jagoan ke nameserver tersebut.
4. Tunggu propagasi (biasanya < 1 jam, maksimal 24 jam).

Setelah zona aktif, buat di Cloudflare DNS:

```
familykep.my.id        (Pages custom domain → otomatis CNAME/flatten)
www.familykep.my.id    CNAME  familykep.pages.dev       (proxied)
api.familykep.my.id    A      187.77.127.151            (DNS only)
dev-api.familykep.my.id A     187.77.127.151            (DNS only)
dev.familykep.my.id    (Pages custom domain → otomatis)
```

Subdomain API **wajib DNS only** (awan abu-abu) agar Certbot HTTP-01 dan pembacaan IP
klien di backend tetap benar.

Tanpa memindahkan zona, deploy tetap bisa diverifikasi lewat
`https://familykep.pages.dev` dan `https://familykep-dev.pages.dev` (tambahkan origin
itu ke `CORS_ORIGINS` backend bila perlu).

---

## 3. API token Cloudflare

Buat di **My Profile → API Tokens → Create Token**, template **Edit Cloudflare
Workers** tidak cukup untuk Pages; gunakan *Custom token*:

| Scope          | Permission |
| -------------- | ---------- |
| Account        | `Cloudflare Pages: Edit` |
| Account        | `Account Settings: Read` |
| Zone (opsional, untuk DNS) | `DNS: Edit`, `Zone: Read` |

Batasi ke akun yang dipakai. Simpan nilainya hanya di GitHub Secrets.

---

## 4. Secrets GitHub

Di kedua environment (`production`, `development`):

| Secret                  | Nilai                                    |
| ----------------------- | ---------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | token dari langkah 3                     |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID (dashboard → Workers & Pages) |

---

## 5. Membuat Pages project (sekali)

```bash
npx wrangler pages project create familykep --production-branch=master
npx wrangler pages project create familykep-dev --production-branch=master
```

Keduanya memakai **direct upload** (bukan Git integration). `--branch=master` pada
deploy membuat hasilnya menjadi deployment production di masing-masing project,
sehingga domain custom-nya langsung terpakai.

Pasang custom domain:

```bash
npx wrangler pages project list
# atau lewat dashboard: Workers & Pages → project → Custom domains
```

---

## 6. File khusus Pages

Ada di `frontend/public/` sehingga ikut tersalin ke `dist/frontend/browser/`:

`_redirects`

```
/* /index.html 200
```

`_headers` — header keamanan, cache panjang untuk aset ber-hash, `index.html`
selalu revalidate:

```
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```

Aset Angular memakai `outputHashing: "all"`, jadi aman di-cache `immutable`
selama 1 tahun.

---

## 7. CORS dan cookie

Frontend memanggil API dengan origin berbeda (tetap satu registrable domain, jadi
`SameSite=Lax` cukup):

- production: `CORS_ORIGINS=https://familykep.my.id,https://www.familykep.my.id`
- development: `CORS_ORIGINS=https://dev.familykep.my.id,http://localhost:4200`

Preview deployment (`https://<hash>.familykep.pages.dev`) **tidak** diizinkan CORS.
Bila ingin dipakai untuk QA, tambahkan origin tersebut ke `CORS_ORIGINS` server lalu
restart PM2.

---

## 8. Verifikasi

```bash
curl -I https://familykep.my.id/
curl -I https://familykep.my.id/main-XXXX.js     # harus immutable
curl -s https://familykep.my.id/unknown-route   # 200 + index.html (SPA fallback)
curl -s https://dev.familykep.my.id/
```

Di browser: buka DevTools → Network, pastikan request ke `api.familykep.my.id`
berstatus 200 dan cookie `ed_token_data` ber-flag `Secure`, `SameSite=Lax`.

---

## 9. Rollback

Cloudflare Pages menyimpan semua deployment. Dashboard → project →
**Deployments** → pilih deployment lama → **Rollback**, atau:

```bash
npx wrangler pages deployment list --project-name=familykep
npx wrangler pages deployment tail --project-name=familykep
```

---

## 10. Cloudflare MCP (opsional, untuk agen)

`opencode.jsonc` di root repo sudah mendaftarkan MCP server resmi:

```jsonc
{
  "mcp": {
    "servers": {
      "cloudflare": { "type": "remote", "url": "https://mcp.cloudflare.com/mcp" }
    }
  }
}
```

Endpoint ini menyediakan seluruh Cloudflare API lewat pola Code Mode
(`search`, `execute`, `docs`, `whoami`) — cukup ~1.000 token konteks. Jalankan
`/mcps` di OpenCode lalu pilih `cloudflare` untuk OAuth. Untuk CI/otomasi, token
dapat dikirim sebagai header `Authorization: Bearer <token>`.

Dokumentasi: <https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/>
