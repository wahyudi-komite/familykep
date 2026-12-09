# Deployment Backend — VPS `187.77.127.151`

Panduan ini memasang **dua environment** untuk Family Visit API di satu VPS:

| Environment | Branch  | Direktori                  | Domain                      | Port | PM2             | Database         |
| ----------- | ------- | -------------------------- | --------------------------- | ---- | --------------- | ---------------- |
| Production  | `master`| `/var/www/familykep`       | `api.familykep.my.id`       | 3001 | `familykep-api`     | `familykep_prod` |
| Development | `dev`   | `/var/www/familykep-dev`   | `dev-api.familykep.my.id`   | 3002 | `familykep-api-dev` | `familykep_dev`  |

Alur deploy: push ke `master`/`dev` → GitHub Actions build + test → SSH ke VPS →
`backend/deploy.sh` menarik kode, `npm ci`, build, migrasi, reload PM2, health check.

Repo bersifat publik, jadi VPS tidak butuh kredensial git.

---

## 1. Prasyarat di VPS

Masuk sebagai user deploy (contoh `wahyudi`):

```bash
ssh wahyudi@187.77.127.151
```

Pastikan tool berikut tersedia:

```bash
node -v          # minimal 22 (disarankan 24)
npm -v
pm2 -v
mysql --version  # MySQL 8
nginx -v
certbot --version
git --version
curl --version
```

Jika Node dipasang lewat nvm, `deploy.sh` otomatis memuat `~/.nvm/nvm.sh`.
Pastikan PM2 ikut start saat reboot:

```bash
pm2 startup systemd -u wahyudi --hp /home/wahyudi
pm2 save
```

---

## 2. DNS

Di pengelola DNS `familykep.my.id`, buat dua record **A** ke `187.77.127.151`:

```
api.familykep.my.id      A   187.77.127.151
dev-api.familykep.my.id  A   187.77.127.151
```

Zona ini memakai nameserver Jagoan Hosting (`ns1/ns2.jagoanhosting.com`), sedangkan
apex/www saat ini di-proxy Cloudflare. Tambahkan kedua record di panel DNS Jagoan
(atau Cloudflare bila zona di-flatten ke sana).

Gunakan mode **DNS only** (awan abu-abu) untuk `api` dan `dev-api` jika memakai
Cloudflare. Dengan proxy aktif, `app.set('trust proxy', 1)` akan membaca IP
Cloudflare, bukan IP klien, sehingga rate limit tidak akurat; verifikasi HTTP-01
Certbot juga bisa terganggu.

Cek propagasi:

```bash
dig +short api.familykep.my.id
dig +short dev-api.familykep.my.id
```

---

## 3. Database MySQL

Buat dua database dan dua user terpisah (jangan pakai `root` untuk aplikasi).
Ganti `PASSWORD_PROD` dan `PASSWORD_DEV` dengan hasil `openssl rand -base64 24`.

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

Pastikan MySQL hanya listen lokal (`bind-address = 127.0.0.1` di
`/etc/mysql/mysql.conf.d/mysqld.cnf`) dan port 3306 tidak dibuka di firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

---

## 4. Checkout kode di VPS

```bash
sudo mkdir -p /var/www
sudo chown -R "$USER":"$USER" /var/www

git clone -b master https://github.com/wahyudi-komite/familykep.git /var/www/familykep
git clone -b dev    https://github.com/wahyudi-komite/familykep.git /var/www/familykep-dev
```

Jika direktori sudah ada, cukup pastikan remote `origin` benar dan branch sesuai.

---

## 5. Konfigurasi `.env`

File `.env` hanya dibuat **sekali di server** dan tidak pernah di-commit
(sudah di-ignore git). Deploy berikutnya tidak menimpanya.

### Production

```bash
cd /var/www/familykep
cp deployment/env/production.env.example backend/.env
chmod 600 backend/.env
nano backend/.env
```

Isi minimal:

- `DB_PASSWORD` → password `familykep_prod`
- `JWT_SECRET` dan `JWT_REFRESH_SECRET` → hasil `openssl rand -base64 48` (dua kali, harus berbeda)
- `SEED_ADMIN_PASSWORD` → password admin awal yang kuat
- `CORS_ORIGINS` → origin frontend production (contoh `https://familykep.my.id`)

### Development

```bash
cd /var/www/familykep-dev
cp deployment/env/development.env.example backend/.env
chmod 600 backend/.env
nano backend/.env
```

Isi `DB_PASSWORD` dengan password `familykep_dev`, dan generate secret JWT baru
(jangan samakan dengan production).

> Nilai `TODO_...` sengaja pendek agar aplikasi gagal start sampai diganti.
> Validasi environment ada di `backend/src/config/env.validation.ts`.

---

## 6. Bootstrap pertama (manual, sekali per environment)

Deploy otomatis mengasumsikan aplikasi sudah pernah jalan minimal sekali.
Jalankan untuk **production**:

```bash
cd /var/www/familykep/backend
npm ci
npm run build
node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
node dist/database/seeds/seed-admin.js

cd /var/www/familykep
PM2_APP_NAME=familykep-api pm2 startOrReload ecosystem.config.cjs \
  --only familykep-api --env production
pm2 save
```

Lalu untuk **development** (ganti path, nama app, dan env):

```bash
cd /var/www/familykep-dev/backend
npm ci
npm run build
node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
node dist/database/seeds/seed-admin.js

cd /var/www/familykep-dev
PM2_APP_NAME=familykep-api-dev pm2 startOrReload ecosystem.config.cjs \
  --only familykep-api-dev --env development
pm2 save
```

Cek proses dan port:

```bash
pm2 status
ss -ltnp | grep -E ':(3001|3002)'
curl -i http://127.0.0.1:3001/api/v1/
curl -i http://127.0.0.1:3002/api/v1/
```

`seed-admin` hanya perlu sekali; menjalankannya lagi akan meng-update user yang sama.

---

## 7. Nginx + HTTPS

```bash
# Production
sudo cp /var/www/familykep/deployment/nginx/api.familykep.my.id.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/api.familykep.my.id.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.familykep.my.id --redirect

# Development
sudo cp /var/www/familykep-dev/deployment/nginx/dev-api.familykep.my.id.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/dev-api.familykep.my.id.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d dev-api.familykep.my.id --redirect
```

Verifikasi:

```bash
curl -i https://api.familykep.my.id/api/v1/
curl -i https://dev-api.familykep.my.id/api/v1/
```

Renewal otomatis sudah disiapkan paket Certbot (`systemctl status certbot.timer`).

---

## 8. GitHub Actions

### 8.1 Buat Environment

Repo → **Settings → Environments → New environment**:

- `production`
- `development`

### 8.2 Isi secrets di masing-masing environment

| Secret           | Nilai                                                        |
| ---------------- | ------------------------------------------------------------ |
| `VPS_HOST`       | `187.77.127.151`                                             |
| `VPS_USERNAME`   | `wahyudi`                                                    |
| `VPS_SSH_KEY`    | isi private key CI (ed25519, tanpa passphrase)                |
| `VPS_PORT`       | `22`                                                         |

CI memakai **SSH key khusus**, bukan password. Public key-nya sudah ditambahkan ke
`~/.ssh/authorized_keys` user deploy dengan komentar `familykep-ci`. Private key
hanya disimpan di GitHub Secrets; jangan commit atau menaruhnya di server.
Untuk rotasi: buat keypair baru, ganti baris public key lama di
`authorized_keys`, lalu perbarui secret `VPS_SSH_KEY`.

### 8.3 Workflow

File: `.github/workflows/deploy-backend.yml`

- `master` → job `deploy-production` → `/var/www/familykep/backend/deploy.sh production`
- `dev` → job `deploy-development` → `/var/www/familykep-dev/backend/deploy.sh development`
- `workflow_dispatch` → jalankan manual dari tab **Actions**, pilih branch.

Kedua job menunggu job `verify` (install, build, 47 unit test) lulus.

---

## 9. Alur deploy harian

```bash
git checkout dev
git add .
git commit -m "feat: ..."
git push origin dev          # deploy ke dev-api

git checkout master
git merge dev
git push origin master      # deploy ke api
```

Workflow hanya terpicu jika ada perubahan di `backend/**`, `ecosystem.config.cjs`,
atau file workflow itu sendiri.

> Workflow harus ada di branch yang di-push. Setelah menambahkan workflow di
> `master`, merge/cherry-pick commit tersebut ke `dev` agar pipeline dev aktif.

Setiap deploy:

1. `git reset --hard` ke `origin/<branch>` (perubahan manual file tracked di server akan hilang)
2. `npm ci --no-audit --no-fund`
3. `npm run build`
4. validasi `.env` dengan `validateEnvironment` (gagal sebelum aplikasi direstart)
5. migrasi TypeORM dari `dist/`
6. `pm2 startOrReload ... --update-env`
7. HTTP health check ke `http://127.0.0.1:<port>/api/v1/`

---

## 10. Operasi dan verifikasi

```bash
pm2 status
pm2 logs familykep-api --lines 100
pm2 logs familykep-api-dev --lines 100
pm2 monit

sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

curl -sS https://api.familykep.my.id/api/v1/
```

Login end-to-end: buka frontend production, login, cek cookie `ed_token_data`
memiliki flag `Secure`, lalu cek endpoint terproteksi (`/api/v1/auth/me`).

Matikan log rotate tak terbatas:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:retain 14
```

---

## 11. Rollback

Migrasi tidak otomatis dibatalkan. Jika rilis berisi migrasi destruktif,
siapkan `migration:revert` sebelum deploy.

```bash
cd /var/www/familykep
git log --oneline -10
git fetch origin master
git reset --hard <commit-yang-aman>

cd backend
npm ci
npm run build
cd ..
PM2_APP_NAME=familykep-api pm2 restart familykep-api --update-env
pm2 save
```

Untuk development, ganti path, nama app, dan branch menjadi `dev`.

---

## 12. Backup database (disarankan)

```bash
mkdir -p ~/backups
mysqldump --single-transaction --routines --triggers familykep_prod \
  | gzip > ~/backups/familykep_prod-$(date +%F-%H%M).sql.gz
```

Contoh cron harian pukul 02.00:

```cron
0 2 * * * mysqldump --single-transaction --routines --triggers familykep_prod | gzip > /home/wahyudi/backups/familykep_prod-$(date +\%F).sql.gz
```

---

## 13. Troubleshooting

| Gejala | Cek |
| --- | --- |
| Actions gagal di `verify` | Jalankan `npm run build` dan `npm test` di `backend/` lokal |
| `node/npm/pm2 not found` via SSH | nvm tidak ada di `~/.nvm`; sesuaikan `NVM_DIR` atau install Node global |
| Deploy sukses tapi 502 | `pm2 status`, port di `backend/.env` vs `proxy_pass` nginx, `pm2 logs` |
| Aplikasi gagal start | `pm2 logs <app> --lines 100`; biasanya validasi env (JWT < 32 karakter / placeholder) |
| Migrasi gagal | kredensial DB, database belum dibuat, atau migrasi sebelumnya belum jalan |
| Cookie login tidak tersimpan | `COOKIE_SECURE=true` hanya untuk HTTPS; origin frontend harus persis ada di `CORS_ORIGINS` |
| Rate limit memblokir | `trust proxy` hanya 1 hop; jangan aktifkan proxy Cloudflare tanpa menyesuaikan |
| Perubahan manual hilang | normal: `deploy.sh` melakukan `git reset --hard`; simpan konfigurasi di `.env` (untracked) |

---

## 14. Catatan frontend

`frontend/src/environments/environment.production.ts` memakai `apiBaseUrl: '/api/v1'`
(relatif). Dua pilihan:

1. **Satu domain** — sajikan frontend di `familykep.my.id` dan proxy `location /api/`
   ke `127.0.0.1:3001` pada vhost frontend. Cookie `SameSite=Lax` tetap terkirim
   karena masih satu site.
2. **Domain API terpisah** — ubah `apiBaseUrl` menjadi
   `https://api.familykep.my.id/api/v1` dan pastikan origin frontend ada di
   `CORS_ORIGINS`. Selama frontend masih `*.familykep.my.id`, `SameSite=Lax`
   cukup; jika beda registrable domain, set `COOKIE_SAME_SITE=none`.
