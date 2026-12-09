#!/usr/bin/env bash
#
# Aktivasi release backend di VPS.
#
# Dipanggil oleh GitHub Actions setelah artifact hasil build diekstrak:
#   bash /var/www/familykep/releases/<sha>/deploy.sh production <sha>
#   bash /var/www/familykep-dev/releases/<sha>/deploy.sh development <sha>
#
# VPS tidak menyimpan source project dan tidak menjalankan build. Script ini:
#   1. install dependency produksi dari package-lock
#   2. validasi .env
#   3. jalankan migrasi dari dist
#   4. arahkan symlink dist/ + node_modules/ ke release baru
#   5. reload PM2 dan health check
#
set -euo pipefail

usage() {
  echo "Usage: $0 <production|development> <release-sha>" >&2
  exit 1
}

ENVIRONMENT="${1:-}"
SHA="${2:-}"

case "$ENVIRONMENT" in
  production)
    APP_DIR="/var/www/familykep"
    PM2_APP_NAME="familykep-api"
    PM2_ENV="production"
    ;;
  development)
    APP_DIR="/var/www/familykep-dev"
    PM2_APP_NAME="familykep-api-dev"
    PM2_ENV="development"
    ;;
  *)
    usage
    ;;
esac

if ! [[ "$SHA" =~ ^[0-9a-f]{7,40}$ ]]; then
  echo "ERROR: release SHA tidak valid: '${SHA}'" >&2
  usage
fi

RELEASE_DIR="$APP_DIR/releases/$SHA"
BACKEND_DIR="$APP_DIR/backend"

# SSH dari GitHub Actions tidak memuat shell interaktif, jadi nvm dimuat manual.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
fi

for bin in node npm pm2 curl; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "ERROR: '$bin' tidak ditemukan di PATH (${ENVIRONMENT})." >&2
    exit 1
  fi
done

if [ ! -d "$RELEASE_DIR/dist" ]; then
  echo "ERROR: dist tidak ditemukan di $RELEASE_DIR/dist" >&2
  exit 1
fi

if [ ! -f "$BACKEND_DIR/.env" ]; then
  echo "ERROR: $BACKEND_DIR/.env belum ada." >&2
  echo "       Salin dari deployment/env/${ENVIRONMENT}.env.example lalu isi nilainya." >&2
  exit 1
fi

echo "==> [${ENVIRONMENT}] Install dependency produksi (${SHA:0:7})"
cd "$RELEASE_DIR"
NODE_ENV=production npm ci --omit=dev --no-audit --no-fund

echo "==> [${ENVIRONMENT}] Validasi environment"
(
  cd "$BACKEND_DIR"
  node --env-file=.env --input-type=module -e "
    const { validateEnvironment } = await import('${RELEASE_DIR}/dist/config/env.validation.js');
    validateEnvironment(process.env);
    console.log('Environment valid');
  "
)

echo "==> [${ENVIRONMENT}] Jalankan migrasi database"
(
  cd "$BACKEND_DIR"
  node "$RELEASE_DIR/node_modules/typeorm/cli.js" \
    migration:run -d "$RELEASE_DIR/dist/database/data-source.js"
)

echo "==> [${ENVIRONMENT}] Aktifkan release ${SHA:0:7}"
rm -rf "$BACKEND_DIR/dist" "$BACKEND_DIR/node_modules"
ln -sfn "$RELEASE_DIR/dist" "$BACKEND_DIR/dist"
ln -sfn "$RELEASE_DIR/node_modules" "$BACKEND_DIR/node_modules"
cp -f "$RELEASE_DIR/package.json" "$BACKEND_DIR/package.json"
cp -f "$RELEASE_DIR/package-lock.json" "$BACKEND_DIR/package-lock.json"
cp -f "$RELEASE_DIR/ecosystem.config.cjs" "$APP_DIR/ecosystem.config.cjs"
install -m 755 "$RELEASE_DIR/deploy.sh" "$APP_DIR/deploy.sh"

echo "==> [${ENVIRONMENT}] Reload PM2: ${PM2_APP_NAME}"
cd "$APP_DIR"
PM2_APP_NAME="$PM2_APP_NAME" pm2 startOrReload ecosystem.config.cjs \
  --only "$PM2_APP_NAME" --env "$PM2_ENV" --update-env
pm2 save

APP_PORT="$(sed -n 's/^APP_PORT=//p' "$BACKEND_DIR/.env" | tail -n 1 | tr -d '"' | tr -d "'" | tr -d '\r')"
APP_PORT="${APP_PORT:-3000}"

echo "==> [${ENVIRONMENT}] Health check http://127.0.0.1:${APP_PORT}/api/v1/"
curl --fail --silent --show-error \
  --retry 10 --retry-delay 3 --retry-connrefused \
  "http://127.0.0.1:${APP_PORT}/api/v1/" >/dev/null

echo "==> [${ENVIRONMENT}] Simpan 3 release terakhir"
cd "$APP_DIR/releases"
ls -1dt */ 2>/dev/null | tail -n +4 | xargs -r rm -rf

echo "==> [${ENVIRONMENT}] Deploy selesai (${SHA:0:7})"
