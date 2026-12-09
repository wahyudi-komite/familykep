/**
 * PM2 ecosystem untuk Family Visit API.
 *
 * Satu file dipakai di dua checkout di VPS:
 *   - /var/www/familykep       (production, branch master, port 3001)
 *   - /var/www/familykep-dev   (development, branch dev, port 3002)
 *
 * Nama proses dan NODE_ENV ditentukan saat deploy (lihat backend/deploy.sh):
 *   PM2_APP_NAME=familykep-api-dev pm2 startOrReload ecosystem.config.cjs \
 *     --only familykep-api-dev --env development
 *
 * APP_PORT, kredensial database, dan secret JWT dibaca dari backend/.env.
 */
const path = require('node:path');

module.exports = {
  apps: [
    {
      name: process.env.PM2_APP_NAME || 'familykep-api',
      cwd: path.join(__dirname, 'backend'),
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      kill_timeout: 5000,
      time: true,
      merge_logs: true,
      env: {
        TZ: 'Asia/Jakarta',
      },
      env_production: {
        NODE_ENV: 'production',
        TZ: 'Asia/Jakarta',
      },
      env_development: {
        NODE_ENV: 'development',
        TZ: 'Asia/Jakarta',
      },
    },
  ],
};
