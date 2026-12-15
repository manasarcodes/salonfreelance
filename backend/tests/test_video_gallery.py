import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, text

from app.api.routes.video_gallery import _validate_social_url
from app.seed import _apply_schema_updates_sync


@pytest.mark.parametrize(
    "url",
    [
        "https://youtu.be/M7lc1UVf-VE",
        "https://www.youtube.com/watch?v=M7lc1UVf-VE",
        "https://m.youtube.com/shorts/M7lc1UVf-VE",
    ],
)
def test_accepts_supported_youtube_url_forms(url: str) -> None:
    assert _validate_social_url("youtube", url) == url


def test_accepts_instagram_reel_and_rejects_profile_urls() -> None:
    reel_url = "https://www.instagram.com/reel/C0ffee123/"
    assert _validate_social_url("instagram", reel_url) == reel_url
    with pytest.raises(HTTPException) as exc_info:
        _validate_social_url("instagram", "https://www.instagram.com/salon/")
    assert "valid Instagram Reel" in exc_info.value.detail


def test_rejects_non_http_social_video_urls() -> None:
    with pytest.raises(HTTPException) as exc_info:
        _validate_social_url("youtube", "javascript://youtube.com/watch?v=M7lc1UVf-VE")
    assert "HTTP or HTTPS" in exc_info.value.detail


def test_legacy_video_gallery_status_is_migrated_to_published_flag() -> None:
    engine = create_engine("sqlite://")
    try:
        with engine.begin() as connection:
            connection.execute(text("CREATE TABLE video_gallery_items (status VARCHAR(12) NOT NULL)"))
            connection.execute(
                text("INSERT INTO video_gallery_items (status) VALUES ('published'), ('draft')")
            )
            _apply_schema_updates_sync(connection)
            rows = connection.execute(
                text("SELECT status, published FROM video_gallery_items ORDER BY status")
            ).all()
        assert rows == [("draft", 0), ("published", 1)]
    finally:
        engine.dispose()
