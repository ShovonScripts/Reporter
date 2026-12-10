# VPS Deployment Guide

Single-VPS setup matching `docs/05-decision-log.md` (D-008 & P-003): Nginx routes `/api/*`, `/sanctum/*`, and `/storage/*` to Laravel, and everything else to Next.js.

## 1. Prerequisites
- Ubuntu 24.04 (or similar) with PHP 8.2+, Composer, Node.js 20+, MySQL 8+, Nginx, and Certbot.

## 2. Backend (`backend/`)
```bash
cd /var/www/prodo-reporter/backend
composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
```
Configure `.env` for production:
- `APP_ENV=production`, `APP_DEBUG=false`
- `APP_URL=https://yourdomain.com`, `FRONTEND_URL=https://yourdomain.com`
- `SANCTUM_STATEFUL_DOMAINS=yourdomain.com`
- `SESSION_DOMAIN=.yourdomain.com`, `SESSION_SECURE_COOKIE=true`
- `DB_CONNECTION=mysql` (required for `FULLTEXT` search)
- `MAIL_MAILER=smtp` (or Postmark/SES/Resend) for newsletter double opt-in & login alerts

Then run:
```bash
php artisan migrate --force
php artisan db:seed --force   # Creates initial admin user & default settings
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

## 3. Frontend (`frontend/`)
```bash
cd /var/www/prodo-reporter/frontend
npm ci
cp .env.local.example .env.local
```
Set `NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1`, `NEXT_PUBLIC_SITE_URL=https://yourdomain.com`, and `API_URL=http://127.0.0.1:8000/api/v1` (or `https://yourdomain.com/api/v1`), then build:
```bash
npm run build
```

## 4. Services & Nginx
1. Copy `deploy/nginx/prodo-reporter.conf` to `/etc/nginx/sites-available/prodo-reporter`, replace `example.com`, symlink to `sites-enabled/`, and run `sudo nginx -t && sudo systemctl reload nginx`.
2. Enable SSL with Certbot: `sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com`.
3. Install systemd units (`deploy/systemd/prodo-nextjs.service` and `deploy/systemd/prodo-queue.service`) to `/etc/systemd/system/`, then:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now prodo-nextjs prodo-queue
   ```
4. Add Laravel scheduler cron (`crontab -e -u www-data`):
   ```
   * * * * * cd /var/www/prodo-reporter/backend && php artisan schedule:run >> /dev/null 2>&1
   ```
