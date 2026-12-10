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

---

## cPanel Deployment (Any Domain, White-Label Ready)

You can install this on any domain with cPanel (supporting PHP 8.2+, MySQL 8+, and cPanel **Setup Node.js App**):

1. **Upload files**: Place `backend/` and `frontend/` in `~/prodo-reporter/` (outside `public_html`).
2. **Create MySQL Database** in cPanel → MySQL Databases, then configure `backend/.env`:
   - `APP_URL=https://yourdomain.com`
   - `FRONTEND_URL=https://yourdomain.com`
   - `SANCTUM_STATEFUL_DOMAINS=yourdomain.com,www.yourdomain.com`
   - `DB_CONNECTION=mysql` + your cPanel DB credentials
   - `MAIL_MAILER=smtp` + your cPanel or transactional SMTP credentials
3. **Initialize Laravel** (via cPanel Terminal or SSH):
   ```bash
   cd ~/prodo-reporter/backend
   composer install --no-dev --optimize-autoloader
   php artisan key:generate
   php artisan migrate --force
   php artisan db:seed --force
   php artisan storage:link
   ```
4. **Build Frontend (Domain-Independent)**:
   In `frontend/.env.local`, use a relative `NEXT_PUBLIC_API_URL` so the build works on any domain:
   ```env
   NEXT_PUBLIC_API_URL=/api/v1
   NEXT_PUBLIC_SITE_URL=https://yourdomain.com
   API_URL=https://yourdomain.com/api/v1
   ```
   Then run `npm ci && npm run build` and start the Node.js App (`npm run start`) in cPanel.
5. **Route Traffic**: Use `deploy/cpanel/.htaccess.example` (or cPanel Application Manager / Apache proxy) to route `/api/*` and `/sanctum/*` to Laravel and `/` to Next.js.
6. **cPanel Cron Jobs**:
   - Queue worker (every minute): `/usr/local/bin/php /home/USER/prodo-reporter/backend/artisan queue:work database --stop-when-empty --tries=3 >/dev/null 2>&1`
   - Scheduler (every minute): `/usr/local/bin/php /home/USER/prodo-reporter/backend/artisan schedule:run >/dev/null 2>&1`
7. **Customize Everything from Admin**:
   Log in at `https://yourdomain.com/admin/login` (default `admin@prodo.test` / `password`), then go to **Settings** (`/admin/settings`) to update:
   - **Admin Name, Email & Password** (change immediately after first login)
   - **Website Name, Meta Description, Accent Color, Header Tagline, Footer Note, Newsletter Heading, Contact Intro**
   - **Journalist Name, Bio, Positioning Line, Social Links, and Contact Details**
