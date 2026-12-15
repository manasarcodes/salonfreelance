import { getStoredToken } from "./api";

export const VIDEO_CATEGORIES = [
  "Men's Transformations",
  "Women's Transformations",
  "Hair Styling",
  "Hair Colouring",
  "Beard & Grooming",
  "Salon Experience",
  "Offers & Promotions",
] as const;

export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];
export type VideoSource = "upload" | "youtube" | "instagram";

export interface VideoGalleryItem {
  id: number;
  title: string;
  description: string;
  category: VideoCategory;
  source_type: VideoSource;
  video_url: string;
  thumbnail_url: string;
  duration_seconds: number | null;
  published: boolean;
  featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init?.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") message = body.detail;
    } catch {
      // The response may not contain JSON.
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const videoGalleryApi = {
  publicList: (page: number, category?: VideoCategory, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), page_size: "12" });
    if (category) params.set("category", category);
    return request<VideoGalleryItem[]>(`/api/video-gallery?${params}`, { signal });
  },
  adminList: () => request<VideoGalleryItem[]>("/api/video-gallery/admin"),
  createSocial: (payload: {
    title: string;
    description: string;
    category: VideoCategory;
    source_type: "youtube" | "instagram";
    video_url: string;
    thumbnail_url: string;
    duration_seconds: number | null;
    published: boolean;
    featured: boolean;
    display_order: number;
  }) => request<VideoGalleryItem>("/api/video-gallery", { method: "POST", body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<VideoGalleryItem>) =>
    request<VideoGalleryItem>(`/api/video-gallery/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  uploadThumbnail: (id: number, file: File) => {
    const form = new FormData();
    form.set("thumbnail_file", file);
    return request<VideoGalleryItem>(`/api/video-gallery/${id}/thumbnail`, { method: "POST", body: form });
  },
  remove: (id: number) => request<void>(`/api/video-gallery/${id}`, { method: "DELETE" }),
  upload: (form: FormData, onProgress: (progress: number) => void) =>
    new Promise<VideoGalleryItem>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/api/video-gallery/upload`);
      const token = getStoredToken();
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onerror = () => reject(new Error("Video upload failed. Check your connection and try again."));
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as VideoGalleryItem);
          } catch {
            reject(new Error("The server returned an invalid upload response."));
          }
          return;
        }
        try {
          const body = JSON.parse(xhr.responseText) as { detail?: string };
          reject(new Error(body.detail || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };
      xhr.send(form);
    }),
};

export function youtubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const id =
      host === "youtu.be"
        ? parsed.pathname.split("/").filter(Boolean)[0]
        : parsed.searchParams.get("v") ||
          parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function formatDuration(seconds: number | null): string {
  if (!seconds) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
