from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

VideoCategory = Literal[
    "Men's Transformations",
    "Women's Transformations",
    "Hair Styling",
    "Hair Colouring",
    "Beard & Grooming",
    "Salon Experience",
    "Offers & Promotions",
]
VideoSource = Literal["upload", "youtube", "instagram"]


class VideoGalleryCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=4000)
    category: VideoCategory
    source_type: Literal["youtube", "instagram"]
    video_url: str = Field(min_length=8, max_length=1000)
    thumbnail_url: str = Field(default="", max_length=1000)
    duration_seconds: int | None = Field(default=None, ge=1, le=86400)
    published: bool = False
    featured: bool = False
    display_order: int = Field(default=0, ge=0)


class VideoGalleryUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    category: VideoCategory | None = None
    video_url: str | None = Field(default=None, min_length=8, max_length=1000)
    thumbnail_url: str | None = Field(default=None, max_length=1000)
    duration_seconds: int | None = Field(default=None, ge=1, le=86400)
    published: bool | None = None
    featured: bool | None = None
    display_order: int | None = Field(default=None, ge=0)


class VideoGalleryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: str
    source_type: VideoSource
    video_url: str
    thumbnail_url: str
    duration_seconds: int | None
    published: bool
    featured: bool
    display_order: int
    created_at: datetime
    updated_at: datetime
