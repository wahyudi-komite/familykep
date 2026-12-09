#!/usr/bin/env bash
#
# Deploy Family Visit API di VPS.
# Dipanggil oleh GitHub Actions (lihat .github/workflows/deploy-backend.yml):
#   bash /var/www/familykep/backend/deploy.sh production
#   bash /var/www/familykep-dev/backend/deploy.sh development
#
# Aman dijalankan manual dari SSH juga.
#
set -euo pipefail

usage() {
  echo "Usage: $0 <production|development>" >&2
  exit 1
}

ENVIRONMENT="${1:-}"
case "$ENVIRONMENT" in
  production)
    DEFAULT_APP_DIR="/var/www/familykep"
    DEFAULT_BRANCH="master"
    DEFAULT_PM2_APP="familykep-api"
    PM2_ENV="production"
    ;;
  development)
    DEFAULT_APP_DIR="/var/www/familykep-dev"
    DEFAULT_BRANCH="dev"
    DEFAULT_PM2_APP="familykep-api-dev"
    PM2_ENV="development"
    ;;
  *)
    usage
    ;;
esac

APP_DIR="${APP_DIR:-$DEFAULT_APP_DIR}"
BRANCH="${BRANCH:-$DEFAULT_BRANCH}"
PM2_APP_NAME="${PM2_APP_NAME:-$DEFAULT_PM2_APP}"

# SSH dari GitHub Actions tidak memuat shell interaktif, jadi nvm dimuat manual
# supaya `node`, `npm`, dan `pm2` tersedia.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
fi

for bin in git node npm pm2 curl; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "ERROR: '$bin' tidak ditemukan di PATH (${ENVIRONMENT})." >&2
    exit 1
  fi
done

if [ ! -d "$APP_DIR/.git" ]; then
  echo "ERROR: $APP_DIR bukan git checkout. Ikuti setup awal di docs/DEPLOYMENT.md." >&2
  exit 1
fi

cd "$APP_DIR"

echo "==> [${ENVIRONMENT}] Sinkronisasi origin/${BRANCH}"
git fetch --prune origin "$BRANCH"
# Deploy selalu mengikuti isi origin. File .env tidak terpengaruh karena di-ignore git.
git reset --hard --quiet
git checkout --quiet -B "$BRANCH" "origin/${BRANCH}"

cd backend

if [ ! -f .env ]; then
  echo "ERROR: $APP_DIR/backend/.env belum ada." >&2
  echo "       Salin dari deployment/env/${ENVIRONMENT}.env.example lalu isi nilainya." >&2
  exit 1
fi

echo "==> [${ENVIRONMENT}] Install dependencies"
npm ci --no-audit --no-fund

echo "==> [${ENVIRONMENT}] Build"
npm run build

echo "==> [${ENVIRONMENT}] Validasi environment"
node --input-type=module -e "
  await import('dotenv/config');
  const { validateEnvironment } = await import('./dist/config/env.validation.js');
  validateEnvironment(process.env);
  console.log('Environment valid');
"

echo "==> [${ENVIRONMENT}] Jalankan migrasi database"
node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js

echo "==> [${ENVIRONMENT}] Reload PM2: ${PM2_APP_NAME}"
cd "$APP_DIR"
PM2_APP_NAME="$PM2_APP_NAME" pm2 startOrReload ecosystem.config.cjs \
  --only "$PM2_APP_NAME" --env "$PM2_ENV" --update-env
pm2 save

APP_PORT="$(sed -n 's/^APP_PORT=//p' backend/.env | tail -n 1 | tr -d '"' | tr -d "'" | tr -d '\r')"
APP_PORT="${APP_PORT:-3000}"

echo "==> [${ENVIRONMENT}] Health check http://127.0.0.1:${APP_PORT}/api/v1/"
curl --fail --silent --show-error \
  --retry 10 --retry-delay 3 --retry-connrefused \
  "http://127.0.0.1:${APP_PORT}/api/v1/" >/dev/null

echo "==> [${ENVIRONMENT}] Deploy selesai"
