# Deployment Backend — VPS `187.77.127.151`

Panduan ini memasang **dua environment** untuk Family Visit API di satu VPS:

| Environment | Branch   | Direktori                | Domain                    | Port | PM2                 | Database         |
| ----------- | -------- | ------------------------ | ------------------------- | ---- | ------------------- | ---------------- |
| Production  | `master` | `/var/www/familykep`     | `api.familykep.my.id`     | 3001 | `familykep-api`     | `familykep_prod` |
| Development | `dev`    | `/var/www/familykep-dev` | `dev-api.familykep.my.id` | 3002 | `familykep-api-dev` | `familykep_dev`  |

**VPS tidak menyimpan source project dan tidak menjalankan build.** GitHub Actions
melakukan build + test, lalu hanya mengirim hasil build ke VPS:

```
release-<sha>.tgz
├── dist/                  # hasil `nest build`
├── package.json           # metadata runtime (type: module)
├── package-lock.json
├── ecosystem.config.cjs
└── deploy.sh
```

Di VPS artifact diekstrak ke `releases/<sha>/`, dependency produksi dipasang,
migrasi dijalankan, lalu `backend/dist` dan `backend/node_modules` diarahkan ke
release tersebut lewat symlink.

---

## 1. Prasyarat di VPS

```bash
ssh wahyudi@187.77.127.151
```

```bash
node -v          # minimal 22 (disarankan 24)
npm -v
pm2 -v
mysql --version  # MySQL 8
nginx -v
certbot --version
curl --version
```

`deploy.sh` memuat `~/.nvm/nvm.sh` otomatis. Pastikan PM2 ikut start saat reboot:

```bash
pm2 startup systemd -u wahyudi --hp /home/wahyudi
pm2 save
```

---

## 2. DNS

Tambahkan dua record **A** ke `187.77.127.151`:

```
api.familykep.my.id      A   187.77.127.151
dev-api.familykep.my.id  A   187.77.127.151
```

Zona memakai nameserver Jagoan Hosting (`ns1/ns2.jagoanhosting.com`), sedangkan
apex/www saat ini di-proxy Cloudflare. Tambahkan record di panel DNS Jagoan
(atau Cloudflare bila zona di-flatten ke sana).

Gunakan mode **DNS only** (awan abu-abu) untuk `api` dan `dev-api` bila memakai
Cloudflare. Dengan proxy aktif, `app.set('trust proxy', 1)` membaca IP Cloudflare,
bukan IP klien, dan verifikasi HTTP-01 Certbot bisa terganggu.

---

## 3. Database MySQL

Buat dua database dan dua user terpisah (jangan `root`). Ganti password dengan
hasil `openssl rand -base64 24`.

```bash
sudo mysql
```

```sql
CREATE DATABASE IF NOT EXISTS familykep_prod
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS familykep_dev
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'familykep_prod'@'localhost' IDENTIFIED BY 'PASSWORD_PROD';
CREATE USER IF NOT EXISTS 'familykep_prod'@'127.0.0.1' IDENTIFIED BY 'PASSWORD_PROD';
GRANT ALL PRIVILEGES ON familykep_prod.* TO 'familykep_prod'@'localhost';
GRANT ALL PRIVILEGES ON familykep_prod.* TO 'familykep_prod'@'127.0.0.1';

CREATE USER IF NOT EXISTS 'familykep_dev'@'localhost' IDENTIFIED BY 'PASSWORD_DEV';
CREATE USER IF NOT EXISTS 'familykep_dev'@'127.0.0.1' IDENTIFIED BY 'PASSWORD_DEV';
GRANT ALL PRIVILEGES ON familykep_dev.* TO 'familykep_dev'@'localhost';
GRANT ALL PRIVILEGES ON familykep_dev.* TO 'familykep_dev'@'127.0.0.1';

FLUSH PRIVILEGES;
```

MySQL cukup listen lokal (`bind-address = 127.0.0.1`) dan jangan dibuka di firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

---

## 4. Direktori aplikasi dan `.env`

Hanya perlu struktur minimal; source tidak di-clone.

```bash
sudo mkdir -p /var/www/familykep/backend /var/www/familykep-dev/backend
sudo chown -R wahyudi:wahyudi /var/www/familykep /var/www/familykep-dev
```

Salin template `.env` dari laptop (jalankan di root repo lokal):

```bash
scp deployment/env/production.env.example \
  wahyudi@187.77.127.151:/var/www/familykep/backend/.env
scp deployment/env/development.env.example \
  wahyudi@187.77.127.151:/var/www/familykep-dev/backend/.env
```

Lalu di VPS isi nilainya:

```bash
chmod 600 /var/www/familykep/backend/.env /var/www/familykep-dev/backend/.env
nano /var/www/familykep/backend/.env
nano /var/www/familykep-dev/backend/.env
```

Yang wajib diganti:

- `DB_PASSWORD` → password user MySQL masing-masing
- `JWT_SECRET` & `JWT_REFRESH_SECRET` → `openssl rand -base64 48` (dua nilai berbeda)
- `SEED_ADMIN_PASSWORD` → password admin awal yang kuat
- `CORS_ORIGINS` → origin frontend

`.env` tidak pernah ditimpa deploy berikutnya.

---

## 5. Deploy pertama

Jalankan workflow (push ke branch atau **Actions → Deploy Backend → Run workflow**).
Workflow akan membuat `releases/<sha>/`, memasang dependency produksi, menjalankan
migrasi, dan menyalakan PM2.

Setelah release pertama sukses, buat admin (sekali per environment):

```bash
cd /var/www/familykep/backend
node dist/database/seeds/seed-admin.js

cd /var/www/familykep-dev/backend
node dist/database/seeds/seed-admin.js
```

Cek:

```bash
pm2 status
ss -ltnp | grep -E ':(3001|3002)'
curl -i http://127.0.0.1:3001/api/v1/
curl -i http://127.0.0.1:3002/api/v1/
```

---

## 6. Nginx + HTTPS

Salin vhost dari laptop:

```bash
scp deployment/nginx/api.familykep.my.id.conf \
  wahyudi@187.77.127.151:/tmp/api.familykep.my.id.conf
scp deployment/nginx/dev-api.familykep.my.id.conf \
  wahyudi@187.77.127.151:/tmp/dev-api.familykep.my.id.conf
```

Di VPS:

```bash
sudo cp /tmp/api.familykep.my.id.conf /etc/nginx/sites-available/
sudo ln -sfn /etc/nginx/sites-available/api.familykep.my.id.conf /etc/nginx/sites-enabled/
sudo cp /tmp/dev-api.familykep.my.id.conf /etc/nginx/sites-available/
sudo ln -sfn /etc/nginx/sites-available/dev-api.familykep.my.id.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx -d api.familykep.my.id --redirect
sudo certbot --nginx -d dev-api.familykep.my.id --redirect
```

Verifikasi:

```bash
curl -i https://api.familykep.my.id/api/v1/
curl -i https://dev-api.familykep.my.id/api/v1/
```

---

## 7. GitHub Actions

### 7.1 Environment

Repo → **Settings → Environments → New environment**: `production`, `development`.

### 7.2 Secrets (masing-masing environment)

| Secret        | Nilai                                          |
| ------------- | ---------------------------------------------- |
| `VPS_HOST`    | `187.77.127.151`                               |
| `VPS_USERNAME`| `wahyudi`                                      |
| `VPS_SSH_KEY` | private key CI (ed25519, tanpa passphrase)     |
| `VPS_PORT`    | `22`                                           |

Public key CI ada di `~/.ssh/authorized_keys` dengan komentar `familykep-ci`.
Private key hanya di GitHub Secrets. Rotasi: buat keypair baru, ganti baris public
key lama, perbarui secret `VPS_SSH_KEY`.

---

## 8. Alur deploy harian

```bash
git checkout dev
git commit -am "feat: ..."
git push origin dev          # deploy ke dev-api

git checkout master
git merge dev
git push origin master      # deploy ke production
```

Urutan yang dijalankan:

1. **CI** — `npm ci`, `npm run build`, `npm test`
2. **Package** — `dist/` + `package.json` + `package-lock.json` +
   `ecosystem.config.cjs` + `deploy.sh` → `release-<sha>.tgz`
3. **Upload** — artifact dikirim ke `/tmp` VPS, lalu diekstrak ke
   `releases/<sha>/`
4. **Install** — `npm ci --omit=dev` di release (hanya dependency produksi)
5. **Validasi** — `validateEnvironment` dari `dist/`
6. **Migrasi** — TypeORM CLI dari `dist/` dengan `.env` server
7. **Aktivasi** — `backend/dist` dan `backend/node_modules` di-symlink ke release baru
8. **Reload** — `pm2 startOrReload ... --update-env`
9. **Health check** — `http://127.0.0.1:<port>/api/v1/`

Release lama disimpan maksimal **3** di `releases/` untuk rollback cepat.

Workflow hanya terpicu bila ada perubahan di `backend/**`, `ecosystem.config.cjs`,
atau file workflow itu sendiri.

---

## 9. Operasi dan verifikasi

```bash
pm2 status
pm2 logs familykep-api --lines 100
pm2 logs familykep-api-dev --lines 100

ls -1dt /var/www/familykep/releases/*/
readlink -f /var/www/familykep/backend/dist

sudo tail -f /var/log/nginx/error.log
```

Login end-to-end: buka frontend, login, cek cookie `ed_token_data` ber-flag
`Secure`, lalu akses `/api/v1/auth/me`.

Log rotate:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:retain 14
```

---

## 10. Rollback

Rollback aplikasi = aktifkan kembali release lama. Migrasi tidak otomatis
dibatalkan.

```bash
ls -1dt /var/www/familykep/releases/*/    # pilih <sha> lama
bash /var/www/familykep/releases/<sha>/deploy.sh production <sha>
```

Atau tanpa install ulang dependency:

```bash
ln -sfn /var/www/familykep/releases/<sha>/dist /var/www/familykep/backend/dist
ln -sfn /var/www/familykep/releases/<sha>/node_modules /var/www/familykep/backend/node_modules
cp /var/www/familykep/releases/<sha>/package.json /var/www/familykep/backend/package.json
PM2_APP_NAME=familykep-api pm2 restart familykep-api --update-env
```

Untuk development ganti path dan nama app.

Jika migrasi rilis baru destruktif, siapkan `migration:revert` dari release lama
sebelum rollback.

---

## 11. Backup database (disarankan)

```bash
mkdir -p ~/backups
mysqldump --single-transaction --routines --triggers familykep_prod \
  | gzip > ~/backups/familykep_prod-$(date +%F-%H%M).sql.gz
```

Cron harian 02.00:

```cron
0 2 * * * mysqldump --single-transaction --routines --triggers familykep_prod | gzip > /home/wahyudi/backups/familykep_prod-$(date +\%F).sql.gz
```

---

## 12. Troubleshooting

| Gejala | Cek |
| --- | --- |
| CI gagal di build/test | Jalankan `npm run build` dan `npm test` di `backend/` lokal |
| Upload artifact gagal | `VPS_SSH_KEY`, `VPS_HOST`, `VPS_PORT`, dan key masih ada di `authorized_keys` |
| `dist tidak ditemukan` | Artifact tidak berisi `dist/`; cek step Package release |
| Aplikasi gagal start | `pm2 logs <app> --lines 100`; biasanya `.env` invalid (JWT < 32 karakter/placeholder) |
| 502 dari nginx | `pm2 status`, port di `.env` vs `proxy_pass`, `readlink -f backend/dist` |
| Migrasi gagal | kredensial DB, database belum dibuat, atau migrasi lama belum jalan |
| Cookie login hilang | `COOKIE_SECURE=true` hanya untuk HTTPS; origin frontend harus ada di `CORS_ORIGINS` |
| Rollback | lihat bagian 10; release lama maksimal 3 |
| Disk penuh | `du -sh /var/www/familykep/releases/*`; hapus release lama secara manual |

---

## 13. Catatan frontend

`frontend/src/environments/environment.production.ts` memakai
`apiBaseUrl: '/api/v1'` (relatif). Dua pilihan:

1. **Satu domain** — frontend di `familykep.my.id`, proxy `location /api/` ke
   `127.0.0.1:3001`. Cookie `SameSite=Lax` tetap terkirim karena satu site.
2. **Domain API terpisah** — ubah `apiBaseUrl` menjadi
   `https://api.familykep.my.id/api/v1` dan pastikan origin frontend ada di
   `CORS_ORIGINS`. Selama masih `*.familykep.my.id`, `SameSite=Lax` cukup; bila
   beda registrable domain, set `COOKIE_SAME_SITE=none`.
