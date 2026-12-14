import pytest
from fastapi import HTTPException

from app.api.routes.video_gallery import extract_youtube_id, validate_instagram_url


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("https://www.youtube.com/watch?v=AbCdEf12345", "AbCdEf12345"),
        ("https://youtu.be/AbCdEf12345?t=30", "AbCdEf12345"),
        ("https://youtube.com/shorts/AbCdEf12345", "AbCdEf12345"),
    ],
)
def test_extract_youtube_id_accepts_standard_urls(url: str, expected: str) -> None:
    assert extract_youtube_id(url) == expected


def test_extract_youtube_id_rejects_non_video_urls() -> None:
    with pytest.raises(HTTPException) as error:
        extract_youtube_id("https://youtube.com/channel/AbCdEf12345")
    assert error.value.status_code == 422


def test_instagram_url_is_normalized_and_not_treated_as_a_video_file() -> None:
    assert validate_instagram_url("https://www.instagram.com/reel/C0ffee123/?igsh=abc") == (
        "https://www.instagram.com/reel/C0ffee123"
    )


def test_instagram_url_rejects_non_instagram_hosts() -> None:
    with pytest.raises(HTTPException) as error:
        validate_instagram_url("https://instagram.com.evil.example/reel/C0ffee123")
    assert error.value.status_code == 422
