import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.api.routes import video_gallery
from app.main import app
from app.models.salon import User


@pytest.fixture
async def video_client(tmp_path):
    engine = create_async_engine(
        f"sqlite+aiosqlite:///{tmp_path / 'video_gallery.db'}",
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    async with session_factory() as session:
        admin = User(
            name="Video Admin",
            email="video-admin@example.test",
            password_hash=hash_password("VideoAdmin!23"),
            role="admin",
        )
        session.add(admin)
        await session.commit()
        token = create_access_token(str(admin.id), admin.role)

    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            yield client, {"Authorization": f"Bearer {token}"}
    finally:
        app.dependency_overrides.pop(get_db, None)
        await engine.dispose()


@pytest.mark.asyncio
async def test_public_video_api_excludes_drafts_until_published(video_client):
    client, headers = video_client
    response = await client.post(
        "/api/admin/videos",
        headers=headers,
        data={
            "title": "Silk Gloss Transformation",
            "description": "A luminous colour refresh.",
            "category": "Women's Transformations",
            "source_type": "youtube",
            "video_url": "https://youtu.be/AbCdEf12345",
            "status": "draft",
            "featured": "false",
            "display_order": "0",
        },
        files={"multipart": (None, "")},
    )
    assert response.status_code == 200
    video_id = response.json()["id"]

    public = await client.get("/api/videos")
    assert public.status_code == 200
    assert public.json() == {"items": [], "total": 0, "offset": 0, "limit": 12}

    updated = await client.patch(
        f"/api/admin/videos/{video_id}",
        headers=headers,
        data={"status": "published", "featured": "true"},
        files={"multipart": (None, "")},
    )
    assert updated.status_code == 200
    assert updated.json()["thumbnail_url"] == "https://i.ytimg.com/vi/AbCdEf12345/hqdefault.jpg"

    public = await client.get("/api/videos?category=Women's%20Transformations")
    assert public.status_code == 200
    assert public.json()["total"] == 1
    assert public.json()["items"][0]["id"] == video_id
    assert public.json()["items"][0]["featured"] is True


@pytest.mark.asyncio
async def test_video_admin_endpoints_require_staff_authentication(video_client):
    client, _ = video_client
    response = await client.get("/api/admin/videos")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_admin_can_upload_and_delete_a_video_file(video_client, tmp_path, monkeypatch):
    client, headers = video_client
    monkeypatch.setattr(video_gallery, "MEDIA_DIR", tmp_path)
    response = await client.post(
        "/api/admin/videos",
        headers=headers,
        data={
            "title": "Atelier Hair Ritual",
            "description": "A behind-the-scenes styling session.",
            "category": "Hair Styling",
            "source_type": "upload",
            "status": "draft",
            "featured": "false",
            "display_order": "0",
        },
        files={"video_file": ("atelier.mp4", b"sample video payload", "video/mp4")},
    )
    assert response.status_code == 200
    video = response.json()
    uploaded_file = tmp_path / video["video_url"].rsplit("/", 1)[-1]
    assert video["video_url"].startswith("/media/video-gallery/")
    assert uploaded_file.read_bytes() == b"sample video payload"

    deleted = await client.delete(f"/api/admin/videos/{video['id']}", headers=headers)
    assert deleted.status_code == 204
    assert not uploaded_file.exists()
