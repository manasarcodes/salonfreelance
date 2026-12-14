# BEAUTY · SKIN · HAIR · YOU — White-Label Luxury Salon Monorepo

Production-ready, white-label luxury salon platform delivered as a unified monorepo with:
1. **Responsive Web Application** (`/web` — React + Vite + TypeScript + Tailwind CSS)
2. **Native Mobile Application** (`/mobile` — React Native + Expo SDK 52 + Expo Router + NativeWind)
3. **Shared FastAPI + PostgreSQL Backend** (`/backend` — FastAPI + Async SQLAlchemy + Pydantic v2 + Alembic)
4. **Shared Brand & API Packages** (`/packages/theme` and `/packages/shared`)

## Monorepo Structure
```text
/
├── /backend          # Python FastAPI + SQLAlchemy (Async) + Pydantic v2 + Alembic + PostgreSQL
├── /web              # React + Vite + TypeScript + Tailwind CSS (Desktop & Mobile Web)
├── /mobile           # React Native + Expo (SDK 52) + Expo Router + NativeWind (iOS & Android)
└── /packages
    ├── /theme        # Single-source white-label brand tokens, palette, typography & contact info
    └── /shared       # Shared TypeScript API types, Zod validation schemas, and API client
```

## White-Label Customization
Edit [`packages/theme/src/tokens.ts`](packages/theme/src/tokens.ts) to customize the brand wordmark, tagline, color palette (`#FAF8F5` alabaster, `#1C1917` espresso, `#E6DFD5` taupe, `#9A7B56` champagne bronze), typography, contact details, and offers across **both** the Web and Native Mobile apps simultaneously.

## Local Development

### 1. Install Monorepo Dependencies
```bash
npm install
```

### 2. Backend (FastAPI + Alembic)
```bash
cd backend
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m app.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000
```

### 3. Web App (React + Vite)
```bash
npm run dev:web
```

### 4. Native Mobile App (Expo SDK 52 + Expo Router)
```bash
npm run dev:mobile
```
*(Set `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000` when testing on a physical device; Android emulator defaults to `http://10.0.2.2:8000` and iOS simulator to `http://127.0.0.1:8000`.)*

### 5. Production PostgreSQL Stack (Docker)
```bash
docker compose up --build
```

## Automated Tests & Typechecks
```bash
# Backend concurrency & business rule tests
cd backend && .venv/Scripts/python.exe -m pytest -v

# Web production build + Mobile TypeScript check
npm run typecheck
```

## Video Gallery Media

The public Photo Gallery and Video Gallery are available under the home page's Gallery section. Staff and admins manage video uploads, YouTube links, Instagram links, publication status, featured placement, and display order at **Admin → Gallery Management → Video Gallery**. Uploaded MP4/WebM files and custom thumbnails are stored under `VIDEO_MEDIA_DIR` (default: `backend/media/video-gallery`); set this to a persistent directory in production. Docker Compose mounts a named `salon_media` volume at `/app/media`.

The default filesystem storage requires a persistent writable volume. Vercel's serverless filesystem is ephemeral and is not suitable for retaining uploaded videos; use a persistent filesystem or object-storage adapter before enabling direct uploads on that deployment.

## Seeded Demo Accounts
- **Admin:** `admin@atelierbeauty.in` / `AtelierAdmin!23`
- **Stylist:** `ananya@atelierbeauty.in` / `StylistPass!23`
- **Client:** `riya@client.in` / `ClientPass!23`
- **Sample Gift Card:** `GFT-LUXE-2026` (₹2,500)


## Deploy the Web + API Together on Vercel

This repository includes a root `vercel.json` configured as a Vercel Services project:

- `web` serves the React + Vite website at `/`.
- `backend` serves the FastAPI API at `/api/*`.
- The API rewrite is listed before the frontend catch-all rewrite.
- No internal service bindings are needed: the browser calls the backend through same-origin `/api/...` URLs.
- `mobile/` is a separate Expo application and is not deployed as a Vercel web service.

### Important monorepo build detail

The `web` service uses the repository root (`.`) as its build root so npm can install the root workspaces and resolve `packages/shared` and `packages/theme`. Its build command is `npm run build:web`, and its output directory is `web/dist`.

### Vercel project setup

1. Push this repository to GitHub and import it into Vercel.
2. In the Vercel project Build & Development settings, select **Services** as the framework (Vercel Services is currently in beta; access may depend on your account).
3. Keep the Vercel project root at the repository root.
4. Add the backend environment variables listed below.
5. Connect a hosted PostgreSQL database and set `DATABASE_URL` to its connection string.
6. Set `APP_ENV=production` and a unique, high-entropy `SECRET_KEY`.
7. Deploy, then verify `https://YOUR-DOMAIN/api/health` and the website root.

### Required backend environment variables

- `APP_ENV=production`
- `SECRET_KEY` — generate a unique random secret; do not use the development default.
- `DATABASE_URL` — hosted PostgreSQL URL. The backend normalizes `postgres://` and `postgresql://` URLs to SQLAlchemy's `asyncpg` driver.
- `PAYMENT_WEBHOOK_SECRET` — set a real provider webhook secret if payment webhooks are enabled; otherwise keep payment integration disabled until configured.
- `CORS_ORIGINS` — include the production website origin if you later use a separate frontend domain or the mobile app. Same-origin web requests do not require CORS.

Razorpay live checkout also requires `RAZORPAY_KEY_ID` (safe to expose to the browser), `RAZORPAY_KEY_SECRET` (server-only), and `RAZORPAY_WEBHOOK_SECRET` (server-only). Configure these before enabling PAY NOW. The backend creates orders and verifies checkout/webhook signatures; no secrets are sent to the frontend.

### Database migrations

Run Alembic migrations against the hosted database before enabling live bookings. From the repository root, with the production `DATABASE_URL` available in your shell:

```bash
cd backend
python -m pip install -r requirements.txt
python -m alembic upgrade head
```

Do not rely on a local SQLite file or run demo seeding automatically in production. Review the seeded demo accounts in this repository and change/remove their credentials before any public launch.

### Local verification

Install workspaces and build the website from the repository root:

```bash
npm ci
npm run build:web
```

For local multi-service routing, use a current Vercel CLI and run `vercel dev` from the repository root. Confirm that `/` serves the website and `/api/health` returns the FastAPI health response.

### Deployment limitations to resolve before accepting real bookings

- Configure a persistent hosted PostgreSQL database and run migrations.
- Review payment provider credentials/webhooks and notification delivery configuration.
- Replace demo admin/staff credentials and rotate all production secrets.
- Test booking creation, concurrent slot booking, login, admin access, and calendar downloads on the deployed URL.
