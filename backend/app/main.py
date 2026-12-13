from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import admin, auth, bookings, catalog, portal
from app.core.config import get_settings
from app.core.database import Base, engine
import app.models  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure schema exists in local SQLite dev mode; PostgreSQL uses Alembic migrations.
    if not settings.is_postgres:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title=f"{settings.APP_NAME} — Luxury Salon API",
    version="1.0.0",
    description="White-label luxury salon booking, consultation, loyalty, and CRM API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(bookings.router)
app.include_router(portal.router)
app.include_router(admin.router)


@app.get("/api/health")
async def healthcheck():
    return {"status": "ok", "brand": settings.APP_NAME}
