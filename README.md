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

## Seeded Demo Accounts
- **Admin:** `admin@atelierbeauty.in` / `AtelierAdmin!23`
- **Stylist:** `ananya@atelierbeauty.in` / `StylistPass!23`
- **Client:** `riya@client.in` / `ClientPass!23`
- **Sample Gift Card:** `GFT-LUXE-2026` (₹2,500)
