import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Film,
  ImagePlus,
  Instagram,
  LoaderCircle,
  Pencil,
  Play,
  Plus,
  Star,
  Trash2,
  Upload,
  Youtube,
} from "lucide-react";
import { api } from "../lib/api";
import type { VideoGalleryItem, VideoSourceType, VideoStatus } from "../types/salon";

const CATEGORIES = [
  "Men's Transformations",
  "Women's Transformations",
  "Hair Styling",
  "Hair Colouring",
  "Beard & Grooming",
  "Salon Experience",
  "Offers & Promotions",
];

type VideoForm = {
  title: string;
  description: string;
  category: string;
  source_type: VideoSourceType;
  video_url: string;
  status: VideoStatus;
  featured: boolean;
  display_order: number;
  duration_seconds: string;
};

const EMPTY_FORM: VideoForm = {
  title: "",
  description: "",
  category: CATEGORIES[0],
  source_type: "upload",
  video_url: "",
  status: "draft",
  featured: false,
  display_order: 0,
  duration_seconds: "",
};

function youtubeId(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") return parsed.pathname.split("/").filter(Boolean)[0] || "";
    if (parsed.pathname === "/watch") return parsed.searchParams.get("v") || "";
    return parsed.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] || "";
  } catch {
    return "";
  }
}

function sourcePreview(source: VideoSourceType, url: string, thumbnail: string, filePreview: string) {
  if (thumbnail) return api.resolveMediaUrl(thumbnail);
  if (source === "upload") return filePreview;
  if (source === "youtube") {
    const id = youtubeId(url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  }
  return "";
}

export function AdminVideoGallery() {
  const [videos, setVideos] = useState<VideoGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VideoGalleryItem | null>(null);
  const [form, setForm] = useState<VideoForm>(EMPTY_FORM);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadVideos = async () => {
    setError("");
    setLoading(true);
    try {
      setVideos(await api.getAdminVideos());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load videos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVideos();
  }, []);

  useEffect(() => {
    if (!videoFile) {
      setVideoPreview("");
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    if (!thumbnailFile) {
      setThumbnailPreview("");
      return;
    }
    const url = URL.createObjectURL(thumbnailFile);
    setThumbnailPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnailFile]);

  const publishedCount = useMemo(() => videos.filter((video) => video.status === "published").length, [videos]);

  const openNew = (source: VideoSourceType = "upload") => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, source_type: source });
    setVideoFile(null);
    setThumbnailFile(null);
    setProgress(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const openEdit = (item: VideoGalleryItem) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category,
      source_type: item.source_type,
      video_url: item.source_type === "upload" ? "" : item.video_url,
      status: item.status,
      featured: item.featured,
      display_order: item.display_order,
      duration_seconds: item.duration_seconds ? String(item.duration_seconds) : "",
    });
    setVideoFile(null);
    setThumbnailFile(null);
    setProgress(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const saveVideo = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    setProgress(0);
    try {
      const payload = {
        ...form,
        video_url: form.source_type === "upload" ? "" : form.video_url.trim(),
        duration_seconds: form.duration_seconds ? Number(form.duration_seconds) : null,
        video_file: videoFile,
        thumbnail_file: thumbnailFile,
      };
      if (editing) await api.updateVideoGalleryItem(editing.id, payload, setProgress);
      else await api.uploadVideoGalleryItem(payload, setProgress);
      setFormOpen(false);
      setNotice(editing ? "Video details saved." : "Video added to the gallery.");
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this video.");
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const deleteVideo = async (item: VideoGalleryItem) => {
    if (!window.confirm(`Delete “${item.title}” from the video gallery?`)) return;
    setError("");
    setNotice("");
    try {
      await api.deleteVideoGalleryItem(item.id);
      setNotice("Video deleted.");
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this video.");
    }
  };

  const moveVideo = async (item: VideoGalleryItem, direction: -1 | 1) => {
    const ordered = [...videos].sort(
      (a, b) => a.display_order - b.display_order || Date.parse(b.created_at) - Date.parse(a.created_at)
    );
    const index = ordered.findIndex((video) => video.id === item.id);
    if (!ordered[index + direction]) return;
    const [moving] = ordered.splice(index, 1);
    ordered.splice(index + direction, 0, moving);
    setError("");
    try {
      await Promise.all(ordered.map((video, position) => api.updateVideoGalleryItem(video.id, {
        ...EMPTY_FORM,
        title: video.title,
        description: video.description,
        category: video.category,
        source_type: video.source_type,
        video_url: video.source_type === "upload" ? "" : video.video_url,
        status: video.status,
        featured: video.featured,
        display_order: position * 10,
        duration_seconds: video.duration_seconds,
      }, () => {})));
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder videos.");
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 rounded-3xl bg-[#3D302C] p-6 text-[#F3EDE4] sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A77B]">Gallery Management · Video Gallery</p>
          <h2 className="mt-2 font-editorial text-3xl">Stories in motion</h2>
          <p className="mt-2 text-sm text-[#F3EDE4]/60">{videos.length} videos · {publishedCount} published</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openNew("upload")} className="inline-flex items-center gap-2 rounded-full bg-[#C6A77B] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#252321] hover:bg-[#F3EDE4]">
            <Upload className="h-4 w-4" /> Upload Video
          </button>
          <button type="button" onClick={() => openNew("youtube")} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-3 text-xs uppercase tracking-wider hover:bg-white/10">
            <Youtube className="h-4 w-4" /> Add YouTube Link
          </button>
          <button type="button" onClick={() => openNew("instagram")} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-3 text-xs uppercase tracking-wider hover:bg-white/10">
            <Instagram className="h-4 w-4" /> Add Instagram Link
          </button>
        </div>
      </div>

      {notice && <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      {formOpen && (
        <form onSubmit={saveVideo} className="rounded-3xl border border-[#E6DFD5] bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7B56]">{editing ? "Edit video" : "Create a gallery story"}</p>
              <h3 className="mt-1 font-editorial text-2xl text-[#3D302C]">{editing ? editing.title : "Add a new video"}</h3>
            </div>
            <button type="button" onClick={() => setFormOpen(false)} className="text-sm text-[#6B625B] underline underline-offset-4">Close</button>
          </div>

          <div className="grid gap-7 lg:grid-cols-[1fr_0.85fr]">
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3D302C]">Video title</span>
                <input required minLength={2} maxLength={180} value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} placeholder="A name for this transformation" className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3D302C]">Description</span>
                <textarea rows={3} value={form.description} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} placeholder="Share a little of the story behind the look" className="w-full resize-y rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[#3D302C]">Category</span>
                  <select value={form.category} onChange={(e) => setForm((v) => ({ ...v, category: e.target.value }))} className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-3 py-3 text-sm">
                    {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[#3D302C]">Duration (seconds)</span>
                  <input type="number" min={1} max={86400} value={form.duration_seconds} onChange={(e) => setForm((v) => ({ ...v, duration_seconds: e.target.value }))} placeholder="Optional" className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-4 py-3 text-sm" />
                </label>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-[#3D302C]">Video source</legend>
                <div className="flex flex-wrap gap-2">
                  {([
                    ["upload", "Direct upload", Upload],
                    ["youtube", "YouTube", Youtube],
                    ["instagram", "Instagram", Instagram],
                  ] as const).map(([source, label, Icon]) => (
                    <button key={source} type="button" onClick={() => setForm((v) => ({ ...v, source_type: source, video_url: source === v.source_type ? v.video_url : "" }))} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs ${form.source_type === source ? "border-[#3D302C] bg-[#3D302C] text-white" : "border-[#DDD2C6] text-[#5E554F]"}`}>
                      <Icon className="h-3.5 w-3.5" /> {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {form.source_type === "upload" ? (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#C6A77B]/70 bg-[#FAF8F5] px-5 py-7 text-center hover:bg-[#E6D6D0]/25">
                  <Upload className="h-6 w-6 text-[#9A7B56]" />
                  <span className="text-sm font-medium text-[#3D302C]">{videoFile?.name || (editing ? "Choose a replacement video file (optional)" : "Choose an MP4 or WebM video")}</span>
                  <span className="text-xs text-[#6B625B]">Maximum file size: 200 MB</span>
                  <input type="file" accept="video/mp4,video/webm,.mp4,.webm" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="sr-only" />
                </label>
              ) : (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3D302C]">{form.source_type === "youtube" ? "YouTube video URL" : "Instagram Reel or video URL"}</span>
                  <input required type="url" value={form.video_url} onChange={(e) => setForm((v) => ({ ...v, video_url: e.target.value }))} placeholder={form.source_type === "youtube" ? "https://youtu.be/…" : "https://www.instagram.com/reel/…"} className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
                  {form.source_type === "instagram" && <p className="text-xs text-[#6B625B]">Instagram links are shown as embeds where supported with a Watch on Instagram link. They are not treated as playable video files.</p>}
                </label>
              )}

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E6DFD5] p-4">
                <ImagePlus className="h-5 w-5 shrink-0 text-[#9A7B56]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-[#3D302C]">Custom thumbnail</span>
                  <span className="block truncate text-xs text-[#6B625B]">{thumbnailFile?.name || "Optional · JPG, PNG, or WebP"}</span>
                </span>
                <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} className="sr-only" />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[#3D302C]">Publish status</span>
                  <select value={form.status} onChange={(e) => setForm((v) => ({ ...v, status: e.target.value as VideoStatus }))} className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-3 py-3 text-sm">
                    <option value="draft">Draft</option><option value="published">Published</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-[#3D302C]">Display order</span>
                  <input type="number" value={form.display_order} onChange={(e) => setForm((v) => ({ ...v, display_order: Number(e.target.value) }))} className="w-full rounded-xl border border-[#DDD2C6] bg-[#FAF8F5] px-4 py-3 text-sm" />
                </label>
              </div>
              <label className="flex items-center gap-3 text-sm text-[#3D302C]">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm((v) => ({ ...v, featured: e.target.checked }))} className="h-4 w-4 accent-[#9A7B56]" />
                Feature this video in the gallery
              </label>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium text-[#3D302C]">Preview</p>
              {form.source_type === "instagram" && !thumbnailFile && !editing?.thumbnail_url ? (
                <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#4E3B37] to-[#1C1917] text-center text-[#F3EDE4]">
                  <Instagram className="h-8 w-8 text-[#C6A77B]" />
                  <p className="mt-3 text-sm">Instagram link preview</p>
                  <p className="mt-1 max-w-xs px-4 text-xs text-white/55">A thumbnail can be uploaded. Instagram remains a link or supported embed.</p>
                  {form.video_url && <a href={form.video_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-[#C6A77B] underline"><ExternalLink className="h-3 w-3" /> Open link</a>}
                </div>
              ) : (
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#3D302C]">
                  {form.source_type === "upload" && videoPreview ? (
                    <video src={videoPreview} controls className="h-full w-full bg-black object-contain" />
                  ) : sourcePreview(form.source_type, form.video_url, thumbnailPreview || editing?.thumbnail_url || "", "") ? (
                    <img src={sourcePreview(form.source_type, form.video_url, thumbnailPreview || editing?.thumbnail_url || "", "")} alt="Video thumbnail preview" className="h-full w-full object-cover" />
                  ) : form.source_type === "upload" && (editing?.source_type === "upload" && !videoFile) ? (
                    <video src={api.resolveMediaUrl(editing.video_url)} controls className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-[#F3EDE4]/60"><Film className="h-8 w-8" /><span className="mt-2 text-xs">Video preview will appear here</span></div>
                  )}
                  <span className="absolute bottom-3 right-3 rounded-full bg-black/70 p-2 text-white"><Play className="h-4 w-4 fill-current" /></span>
                </div>
              )}
              {progress !== null && saving && (
                <div className="space-y-2 rounded-xl bg-[#FAF8F5] p-4">
                  <div className="flex justify-between text-xs text-[#5E554F]"><span>Uploading…</span><span>{progress}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#DDD2C6]"><div className="h-full bg-[#9A7B56] transition-all" style={{ width: `${progress}%` }} /></div>
                </div>
              )}
            </div>
          </div>
          {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
          <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-[#E6DFD5] pt-5">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-full border border-[#DDD2C6] px-5 py-3 text-xs uppercase tracking-wider text-[#5E554F]">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-6 py-3 text-xs uppercase tracking-wider text-[#F3EDE4] hover:bg-[#9A7B56] disabled:opacity-60">
              {saving ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Saving</> : <><Check className="h-4 w-4" /> {editing ? "Save changes" : "Save video"}</>}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-12 text-center text-sm text-[#6B625B]">Loading your video library…</div>
      ) : videos.length === 0 && error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center">
          <p className="text-sm text-red-700">The video library could not be loaded.</p>
          <button type="button" onClick={() => void loadVideos()} className="mt-3 text-xs font-medium text-red-800 underline underline-offset-4">Try again</button>
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#C6A77B]/50 bg-white px-6 py-16 text-center">
          <Film className="mx-auto h-9 w-9 text-[#9A7B56]" />
          <h3 className="mt-4 font-editorial text-2xl text-[#3D302C]">Your video gallery is ready for its first story.</h3>
          <p className="mt-2 text-sm text-[#6B625B]">Upload a transformation or add a social video link. Drafts stay private until published.</p>
          <button type="button" onClick={() => openNew("upload")} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-5 py-3 text-xs uppercase tracking-wider text-white"><Plus className="h-4 w-4" /> Add first video</button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {videos.map((item, index) => {
            const thumbnail = sourcePreview(item.source_type, item.video_url, item.thumbnail_url, "");
            return (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-[#E6DFD5] bg-white">
                <div className="relative aspect-video bg-gradient-to-br from-[#5A4540] to-[#252321]">
                  {thumbnail ? <img src={thumbnail} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#C6A77B]"><Instagram className="h-8 w-8" /></div>}
                  <span className="absolute left-3 top-3 rounded-full bg-[#1C1917]/75 px-2.5 py-1 text-[9px] uppercase tracking-wider text-white">{item.source_type}</span>
                  <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[9px] uppercase tracking-wider ${item.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-[#F3EDE4] text-[#6B625B]"}`}>{item.status}</span>
                  {item.featured && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#C6A77B] px-2.5 py-1 text-[9px] uppercase tracking-wider text-[#252321]"><Star className="h-3 w-3 fill-current" /> Featured</span>}
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#9A7B56]">{item.category} · Order {item.display_order}</p>
                    <h3 className="mt-1 line-clamp-1 font-editorial text-xl text-[#3D302C]">{item.title}</h3>
                    <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-relaxed text-[#6B625B]">{item.description || "No description added."}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E6DFD5] pt-3">
                    <div className="flex gap-1">
                      <button type="button" disabled={index === 0} onClick={() => void moveVideo(item, -1)} aria-label={`Move ${item.title} up`} className="rounded-lg p-2 text-[#6B625B] hover:bg-[#F3EDE4] disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                      <button type="button" disabled={index === videos.length - 1} onClick={() => void moveVideo(item, 1)} aria-label={`Move ${item.title} down`} className="rounded-lg p-2 text-[#6B625B] hover:bg-[#F3EDE4] disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                    </div>
                    <div className="flex gap-1">
                      {item.source_type === "instagram" && <a href={item.video_url} target="_blank" rel="noreferrer" aria-label="Open on Instagram" className="rounded-lg p-2 text-[#6B625B] hover:bg-[#F3EDE4]"><ExternalLink className="h-4 w-4" /></a>}
                      <button type="button" onClick={() => openEdit(item)} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-[#6B625B] hover:bg-[#F3EDE4]"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => void deleteVideo(item)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
