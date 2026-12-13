# BEAUTY · SKIN · HAIR · YOU — White-Label Luxury Salon Platform

Production-ready, white-label luxury salon web application built with **React + Vite + TypeScript + Tailwind CSS** and **Python FastAPI + Async SQLAlchemy + Pydantic v2 + Alembic + PostgreSQL**.

## White-Label Customization
- **Brand Identity, Copy & Palette:** Edit [`frontend/src/config/theme.ts`](frontend/src/config/theme.ts) and CSS custom properties in [`frontend/src/index.css`](frontend/src/index.css) (`#FAF8F5` alabaster, `#1C1917` espresso, `#E6DFD5` taupe, `#9A7B56` champagne bronze).
- **Backend App Name & Secrets:** Configure `backend/.env` from [`backend/.env.example`](backend/.env.example).

## Local Development

### 1. Backend (FastAPI)
```bash
cd backend
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m app.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm run dev
```

### 3. Production PostgreSQL Stack (Docker)
```bash
docker compose up --build
```

## Automated Concurrency & Business Rule Tests
```bash
cd backend
.venv/Scripts/python.exe -m pytest -v
```

## Seeded Demo Accounts
- **Admin:** `admin@atelierbeauty.in` / `AtelierAdmin!23`
- **Stylist:** `ananya@atelierbeauty.in` / `StylistPass!23`
- **Client:** `riya@client.in` / `ClientPass!23`
- **Sample Gift Card:** `GFT-LUXE-2026` (₹2,500)
