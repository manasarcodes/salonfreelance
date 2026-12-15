from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import admin, auth, bookings, catalog, portal, video_gallery
from app.core.config import get_settings
from app.core.database import engine
from app.seed import seed_database
import app.models  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure schema and initial catalog/demo data exist on first boot.
    await seed_database()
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
app.include_router(video_gallery.router)
video_gallery.MEDIA_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/media", StaticFiles(directory=str(video_gallery.MEDIA_DIR.parent)), name="media")


@app.get("/api/health")
async def healthcheck():
    return {"status": "ok", "brand": settings.APP_NAME}
