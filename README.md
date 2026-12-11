# Sri Vinayaga Rings — Mobile-First E-Commerce & Admin Platform

Production-ready full-stack e-commerce storefront and admin portal built with React, TypeScript, Tailwind CSS, Express, MySQL (`svsvr_` prefixed tables), Nodemailer SMTP, and a dedicated PHP image storage backend.

## 1. Quick Start

```bash
npm install
npm run db:init
npm run dev
```

- Storefront: `http://localhost:5173`
- Admin Portal: `http://localhost:5173/admin` (`admin` / `AdmiN@765`)
- Backend API: `http://localhost:5000`

## 2. Production Build & Start

```bash
npm run build
npm start
```

The Express server in `dist-server/index.js` serves both `/api/*` endpoints and the compiled Vite SPA from `dist/`.

## 3. PHP Image Storage Setup (`ztoitech.com/svsvr/`)

Upload everything inside `php-storage/` to your cPanel directory mapped to `https://ztoitech.com/svsvr/`:

- `upload.php`
- `delete.php`
- `config.php`
- `index.php`
- `.htaccess`
- `uploads/.htaccess`

> For production security, set a matching random secret in `php-storage/config.php` (`STORAGE_SECRET`) and in `.env` (`PHP_STORAGE_SECRET`).

## 4. Database Tables (`svsvr_` prefix)

Only tables prefixed with `svsvr_` are created or modified:
`svsvr_users`, `svsvr_products`, `svsvr_product_sizes`, `svsvr_product_prices`, `svsvr_gallery`, `svsvr_orders`, `svsvr_order_items`, `svsvr_contacts`.
