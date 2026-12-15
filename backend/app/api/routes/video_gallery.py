import re
import uuid
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_roles
from app.models.video_gallery import VideoGalleryItem
from app.schemas.video_gallery import VideoCategory, VideoGalleryCreate, VideoGalleryOut, VideoGalleryUpdate

router = APIRouter(prefix="/api/video-gallery", tags=["Video Gallery"])
MEDIA_DIR = Path(__file__).resolve().parents[3] / "media" / "video-gallery"
MAX_VIDEO_BYTES = 200 * 1024 * 1024
MAX_THUMBNAIL_BYTES = 10 * 1024 * 1024
ALLOWED_VIDEO_TYPES = {"video/mp4": ".mp4", "video/webm": ".webm"}
ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _validate_social_url(source_type: str, url: str) -> str:
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower()
    if parsed.scheme not in {"http", "https"}:
        raise HTTPException(status_code=422, detail="Video links must use HTTP or HTTPS.")
    if source_type == "youtube":
        if host not in {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"}:
            raise HTTPException(status_code=422, detail="Enter a valid YouTube video URL.")
        if host.endswith("youtu.be"):
            video_id = parsed.path.strip("/").split("/")[0]
        else:
            match = re.match(r"^/(?:watch|embed|shorts)/([^/?]+)", parsed.path)
            video_id = parsed.query and next(
                (value for key, value in (part.split("=", 1) for part in parsed.query.split("&") if "=" in part) if key == "v"),
                "",
            ) or (match.group(1) if match else "")
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
            raise HTTPException(status_code=422, detail="The YouTube URL does not contain a valid video ID.")
    elif source_type == "instagram":
        if host not in {"instagram.com", "www.instagram.com", "m.instagram.com"} or not re.match(
            r"^/(?:reel|reels|p|tv)/[^/]+", parsed.path
        ):
            raise HTTPException(status_code=422, detail="Enter a valid Instagram Reel or video URL.")
    return url.strip()


async def _save_upload(upload: UploadFile, allowed_types: dict[str, str], max_bytes: int) -> str:
    extension = allowed_types.get(upload.content_type or "")
    if not extension:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {upload.content_type or 'unknown'}.")
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{extension}"
    destination = MEDIA_DIR / filename
    size = 0
    try:
        with destination.open("wb") as target:
            while chunk := await upload.read(1024 * 1024):
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(status_code=413, detail="The uploaded file exceeds the allowed size.")
                target.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        await upload.close()
    if size == 0:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    return f"/media/video-gallery/{filename}"


def _ordered_query(*, public_only: bool):
    query = select(VideoGalleryItem)
    if public_only:
        query = query.where(VideoGalleryItem.published.is_(True))
    return query.order_by(VideoGalleryItem.display_order, VideoGalleryItem.featured.desc(), VideoGalleryItem.id.desc())


@router.get("", response_model=list[VideoGalleryOut])
async def list_public_videos(
    category: VideoCategory | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=48),
    db: AsyncSession = Depends(get_db),
):
    query = _ordered_query(public_only=True)
    if category:
        query = query.where(VideoGalleryItem.category == category)
    result = await db.execute(query.offset((page - 1) * page_size).limit(page_size))
    return list(result.scalars().all())


@router.get("/admin", response_model=list[VideoGalleryOut])
async def list_admin_videos(
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    result = await db.execute(_ordered_query(public_only=False))
    return list(result.scalars().all())


@router.post("", response_model=VideoGalleryOut, status_code=status.HTTP_201_CREATED)
async def create_social_video(
    payload: VideoGalleryCreate,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    video_url = _validate_social_url(payload.source_type, payload.video_url)
    thumbnail = payload.thumbnail_url
    if payload.source_type == "youtube" and not thumbnail:
        video_id = re.search(r"(?:youtu\.be/|[?&]v=|/embed/|/shorts/)([A-Za-z0-9_-]{11})", video_url)
        if video_id:
            thumbnail = f"https://img.youtube.com/vi/{video_id.group(1)}/hqdefault.jpg"
    item = VideoGalleryItem(
        **payload.model_dump(exclude={"video_url", "thumbnail_url"}),
        video_url=video_url,
        thumbnail_url=thumbnail,
        status="published" if payload.published else "draft",
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.post("/upload", response_model=VideoGalleryOut, status_code=status.HTTP_201_CREATED)
async def upload_video(
    title: str = Form(min_length=2, max_length=160),
    description: str = Form(default="", max_length=4000),
    category: VideoCategory = Form(),
    published: bool = Form(default=False),
    featured: bool = Form(default=False),
    display_order: int = Form(default=0, ge=0),
    duration_seconds: int | None = Form(default=None, ge=1, le=86400),
    video_file: UploadFile = File(),
    thumbnail_file: UploadFile | None = File(default=None),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    video_url = await _save_upload(video_file, ALLOWED_VIDEO_TYPES, MAX_VIDEO_BYTES)
    thumbnail_url = ""
    try:
        if thumbnail_file:
            thumbnail_url = await _save_upload(thumbnail_file, ALLOWED_IMAGE_TYPES, MAX_THUMBNAIL_BYTES)
        item = VideoGalleryItem(
            title=title,
            description=description,
            category=category,
            source_type="upload",
            video_url=video_url,
            thumbnail_url=thumbnail_url,
            duration_seconds=duration_seconds,
            status="published" if published else "draft",
            published=published,
            featured=featured,
            display_order=display_order,
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item
    except Exception:
        for media_url in (video_url, thumbnail_url):
            if media_url:
                (MEDIA_DIR / Path(media_url).name).unlink(missing_ok=True)
        raise


@router.patch("/{item_id}", response_model=VideoGalleryOut)
async def update_video(
    item_id: int,
    payload: VideoGalleryUpdate,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    item = await db.get(VideoGalleryItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Video not found.")
    changes = payload.model_dump(exclude_unset=True)
    if "video_url" in changes and item.source_type != "upload":
        changes["video_url"] = _validate_social_url(item.source_type, changes["video_url"])
    if "published" in changes:
        item.status = "published" if changes["published"] else "draft"
    for key, value in changes.items():
        setattr(item, key, value)
    await db.commit()
    await db.refresh(item)
    return item


@router.post("/{item_id}/thumbnail", response_model=VideoGalleryOut)
async def upload_thumbnail(
    item_id: int,
    thumbnail_file: UploadFile = File(),
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    item = await db.get(VideoGalleryItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Video not found.")
    thumbnail_url = await _save_upload(thumbnail_file, ALLOWED_IMAGE_TYPES, MAX_THUMBNAIL_BYTES)
    old_thumbnail = item.thumbnail_url
    try:
        item.thumbnail_url = thumbnail_url
        await db.commit()
        await db.refresh(item)
    except Exception:
        await db.rollback()
        (MEDIA_DIR / Path(thumbnail_url).name).unlink(missing_ok=True)
        raise
    if old_thumbnail.startswith("/media/video-gallery/"):
        (MEDIA_DIR / Path(old_thumbnail).name).unlink(missing_ok=True)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_video(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _: object = Depends(require_roles("admin")),
):
    item = await db.get(VideoGalleryItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Video not found.")
    media_urls = (item.video_url, item.thumbnail_url)
    await db.delete(item)
    await db.commit()
    for media_url in media_urls:
        if media_url.startswith("/media/video-gallery/"):
            (MEDIA_DIR / Path(media_url).name).unlink(missing_ok=True)
