import os
import re
import uuid
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_roles
from app.models.salon import User
from app.models.video_gallery import VideoGalleryItem

router = APIRouter(tags=["Video Gallery"])
MEDIA_DIR = Path(
    os.environ.get(
        "VIDEO_MEDIA_DIR",
        str(Path(__file__).resolve().parents[3] / "media" / "video-gallery"),
    )
)
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
VIDEO_CATEGORIES = {
    "Men's Transformations",
    "Women's Transformations",
    "Hair Styling",
    "Hair Colouring",
    "Beard & Grooming",
    "Salon Experience",
    "Offers & Promotions",
}
VIDEO_EXTENSIONS = {".mp4", ".webm"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_VIDEO_BYTES = 200 * 1024 * 1024
MAX_IMAGE_BYTES = 10 * 1024 * 1024


def extract_youtube_id(url: str) -> str:
    parsed = urlparse(url.strip())
    host = parsed.netloc.lower().split(":")[0]
    video_id = ""
    if host in {"youtu.be", "www.youtu.be"}:
        video_id = parsed.path.strip("/").split("/")[0]
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"}:
        if parsed.path == "/watch":
            from urllib.parse import parse_qs

            video_id = parse_qs(parsed.query).get("v", [""])[0]
        else:
            match = re.match(r"^/(?:embed|shorts|live)/([^/?]+)", parsed.path)
            video_id = match.group(1) if match else ""
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
        raise HTTPException(status_code=422, detail="Enter a valid YouTube video URL")
    return video_id


def validate_instagram_url(url: str) -> str:
    parsed = urlparse(url.strip())
    host = parsed.netloc.lower().split(":")[0]
    if parsed.scheme != "https" or host not in {"instagram.com", "www.instagram.com"}:
        raise HTTPException(status_code=422, detail="Enter a valid Instagram Reel or video URL")
    if not re.match(r"^/(?:reel|reels|p|tv)/[A-Za-z0-9_-]+", parsed.path):
        raise HTTPException(status_code=422, detail="Enter an Instagram Reel or video URL")
    return url.strip().split("?")[0].rstrip("/")


def serialize_video(item: VideoGalleryItem) -> dict:
    return {
        "id": item.id,
        "title": item.title,
        "description": item.description,
        "category": item.category,
        "source_type": item.source_type,
        "video_url": item.video_url,
        "thumbnail_url": item.thumbnail_url,
        "status": item.status,
        "featured": item.featured,
        "display_order": item.display_order,
        "duration_seconds": item.duration_seconds,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
    }


async def _store_file(upload: UploadFile, allowed_extensions: set[str], max_bytes: int) -> str:
    suffix = Path(upload.filename or "").suffix.lower()
    if suffix not in allowed_extensions:
        raise HTTPException(status_code=422, detail=f"Unsupported file type: {suffix or 'unknown'}")
    content_type = (upload.content_type or "").lower()
    if allowed_extensions == VIDEO_EXTENSIONS and content_type not in {"video/mp4", "video/webm", "application/octet-stream"}:
        raise HTTPException(status_code=422, detail="Upload an MP4 or WebM video")
    if allowed_extensions == IMAGE_EXTENSIONS and content_type not in {
        "image/jpeg", "image/png", "image/webp", "application/octet-stream"
    }:
        raise HTTPException(status_code=422, detail="Upload a JPG, PNG, or WebP thumbnail")

    file_name = f"{uuid.uuid4().hex}{suffix}"
    destination = MEDIA_DIR / file_name
    size = 0
    try:
        with destination.open("wb") as target:
            while chunk := await upload.read(1024 * 1024):
                size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(status_code=413, detail="Uploaded file exceeds the allowed size")
                target.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        await upload.close()
    if size == 0:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail="Uploaded file is empty")
    return f"/media/video-gallery/{file_name}"


def _remove_media(url: str) -> None:
    prefix = "/media/video-gallery/"
    if url.startswith(prefix):
        (MEDIA_DIR / Path(url[len(prefix):]).name).unlink(missing_ok=True)


def _validate_source(source_type: str, video_url: str, video_file: UploadFile | None) -> tuple[str, str]:
    if source_type == "upload":
        if video_file is None:
            raise HTTPException(status_code=422, detail="Choose an MP4 or WebM video file")
        return "", ""
    if video_file is not None:
        raise HTTPException(status_code=422, detail="A video file is only valid for uploaded videos")
    if source_type == "youtube":
        video_id = extract_youtube_id(video_url)
        return f"https://www.youtube.com/watch?v={video_id}", f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    if source_type == "instagram":
        return validate_instagram_url(video_url), ""
    raise HTTPException(status_code=422, detail="Choose upload, YouTube, or Instagram as the video source")


@router.get("/api/videos")
async def list_public_videos(
    category: str | None = None,
    offset: int = 0,
    limit: int = 12,
    db: AsyncSession = Depends(get_db),
):
    if category and category not in VIDEO_CATEGORIES:
        raise HTTPException(status_code=422, detail="Unknown video category")
    offset = max(offset, 0)
    limit = min(max(limit, 1), 48)
    query = select(VideoGalleryItem).where(VideoGalleryItem.status == "published")
    if category:
        query = query.where(VideoGalleryItem.category == category)
    count_query = select(func.count()).select_from(VideoGalleryItem).where(VideoGalleryItem.status == "published")
    if category:
        count_query = count_query.where(VideoGalleryItem.category == category)
    total = await db.scalar(count_query)
    items = await db.execute(
        query.order_by(VideoGalleryItem.featured.desc(), VideoGalleryItem.display_order, VideoGalleryItem.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return {"items": [serialize_video(item) for item in items.scalars().all()], "total": total or 0, "offset": offset, "limit": limit}


@router.get("/api/admin/videos")
async def list_admin_videos(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin", "staff")),
):
    result = await db.execute(
        select(VideoGalleryItem).order_by(VideoGalleryItem.display_order, VideoGalleryItem.created_at.desc())
    )
    return [serialize_video(item) for item in result.scalars().all()]


@router.post("/api/admin/videos")
async def create_video(
    title: str = Form(..., min_length=2, max_length=180),
    description: str = Form(""),
    category: str = Form(...),
    source_type: Literal["upload", "youtube", "instagram"] = Form(...),
    video_url: str = Form(""),
    status: Literal["published", "draft"] = Form("draft"),
    featured: bool = Form(False),
    display_order: int = Form(0),
    duration_seconds: int | None = Form(None, ge=1, le=86400),
    video_file: UploadFile | None = File(None),
    thumbnail_file: UploadFile | None = File(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin", "staff")),
):
    if category not in VIDEO_CATEGORIES:
        raise HTTPException(status_code=422, detail="Choose a valid video category")
    normalized_url, generated_thumbnail = _validate_source(source_type, video_url, video_file)
    video_path = await _store_file(video_file, VIDEO_EXTENSIONS, MAX_VIDEO_BYTES) if video_file else normalized_url
    thumbnail_url = await _store_file(thumbnail_file, IMAGE_EXTENSIONS, MAX_IMAGE_BYTES) if thumbnail_file else generated_thumbnail
    if source_type == "instagram" and not thumbnail_url:
        thumbnail_url = ""
    item = VideoGalleryItem(
        title=title.strip(),
        description=description.strip(),
        category=category,
        source_type=source_type,
        video_url=video_path,
        thumbnail_url=thumbnail_url,
        status=status,
        featured=featured,
        display_order=display_order,
        duration_seconds=duration_seconds,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return serialize_video(item)


@router.patch("/api/admin/videos/{video_id}")
async def update_video(
    video_id: int,
    title: str | None = Form(None, min_length=2, max_length=180),
    description: str | None = Form(None),
    category: str | None = Form(None),
    source_type: Literal["upload", "youtube", "instagram"] | None = Form(None),
    video_url: str | None = Form(None),
    status: Literal["published", "draft"] | None = Form(None),
    featured: bool | None = Form(None),
    display_order: int | None = Form(None),
    duration_seconds: int | None = Form(None, ge=1, le=86400),
    video_file: UploadFile | None = File(None),
    thumbnail_file: UploadFile | None = File(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin", "staff")),
):
    item = await db.get(VideoGalleryItem, video_id)
    if not item:
        raise HTTPException(status_code=404, detail="Video not found")
    updated_category = category if category is not None else item.category
    updated_source = source_type if source_type is not None else item.source_type
    if updated_category not in VIDEO_CATEGORIES:
        raise HTTPException(status_code=422, detail="Choose a valid video category")
    if title is not None:
        item.title = title.strip()
    if description is not None:
        item.description = description.strip()
    item.category = updated_category
    if status is not None:
        item.status = status
    if featured is not None:
        item.featured = featured
    if display_order is not None:
        item.display_order = display_order
    if duration_seconds is not None:
        item.duration_seconds = duration_seconds

    source_changed = updated_source != item.source_type
    external_url_changed = updated_source != "upload" and video_url is not None
    if source_changed or video_file or external_url_changed:
        normalized_url, generated_thumbnail = _validate_source(updated_source, video_url or "", video_file)
        new_video_url = await _store_file(video_file, VIDEO_EXTENSIONS, MAX_VIDEO_BYTES) if video_file else normalized_url
        if item.source_type == "upload" and item.video_url != new_video_url:
            _remove_media(item.video_url)
        item.video_url = new_video_url
        previous_source = item.source_type
        item.source_type = updated_source
        if not thumbnail_file and (
            (source_changed and previous_source == "youtube")
            or (
                updated_source == "youtube"
                and (
                    not item.thumbnail_url
                    or item.thumbnail_url.startswith("https://i.ytimg.com/vi/")
                )
            )
        ):
            item.thumbnail_url = generated_thumbnail
    if thumbnail_file:
        new_thumbnail = await _store_file(thumbnail_file, IMAGE_EXTENSIONS, MAX_IMAGE_BYTES)
        _remove_media(item.thumbnail_url)
        item.thumbnail_url = new_thumbnail
    await db.commit()
    await db.refresh(item)
    return serialize_video(item)


@router.delete("/api/admin/videos/{video_id}", status_code=204)
async def delete_video(
    video_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin", "staff")),
):
    item = await db.get(VideoGalleryItem, video_id)
    if not item:
        raise HTTPException(status_code=404, detail="Video not found")
    video_url, thumbnail_url = item.video_url, item.thumbnail_url
    await db.delete(item)
    await db.commit()
    _remove_media(video_url)
    _remove_media(thumbnail_url)
