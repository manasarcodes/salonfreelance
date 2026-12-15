import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Film, Link2, LoaderCircle, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import {
  VIDEO_CATEGORIES,
  videoGalleryApi,
  youtubeVideoId,
  type VideoCategory,
  type VideoGalleryItem,
  type VideoSource,
} from "../lib/videoGalleryApi";

type VideoForm = {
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
};

const emptyForm = (source_type: VideoSource = "upload"): VideoForm => ({
  title: "",
  description: "",
  category: "Women's Transformations",
  source_type,
  video_url: "",
  thumbnail_url: "",
  duration_seconds: null,
  published: false,
  featured: false,
  display_order: 0,
});

function getThumbnail(item: VideoGalleryItem) {
  if (item.thumbnail_url) return item.thumbnail_url;
  const id = item.source_type === "youtube" ? youtubeVideoId(item.video_url) : null;
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}

export function AdminVideoGallery() {
  const [items, setItems] = useState<VideoGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VideoGalleryItem | null>(null);
  const [form, setForm] = useState<VideoForm>(emptyForm());
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const videoPreviewRef = useRef<string | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState("");

  const load = async () => {
    setError("");
    try {
      setItems(await videoGalleryApi.adminList());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load videos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(
    () => () => {
      if (videoPreviewRef.current) URL.revokeObjectURL(videoPreviewRef.current);
    },
    []
  );

  useEffect(() => {
    if (!thumbnailFile) {
      setThumbnailPreviewUrl("");
      return;
    }
    const previewUrl = URL.createObjectURL(thumbnailFile);
    setThumbnailPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [thumbnailFile]);

  const openForm = (source: VideoSource) => {
    setEditing(null);
    setForm(emptyForm(source));
    setVideoFile(null);
    setThumbnailFile(null);
    setError("");
    setFormOpen(true);
  };

  const editItem = (item: VideoGalleryItem) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category,
      source_type: item.source_type,
      video_url: item.video_url,
      thumbnail_url: item.thumbnail_url,
      duration_seconds: item.duration_seconds,
      published: item.published,
      featured: item.featured,
      display_order: item.display_order,
    });
    setVideoFile(null);
    setThumbnailFile(null);
    setError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (videoPreviewRef.current) URL.revokeObjectURL(videoPreviewRef.current);
    videoPreviewRef.current = null;
    setFormOpen(false);
    setEditing(null);
    setVideoFile(null);
    setThumbnailFile(null);
    setProgress(null);
    setError("");
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await videoGalleryApi.update(editing.id, {
          title: form.title,
          description: form.description,
          category: form.category,
          video_url: editing.source_type === "upload" ? undefined : form.video_url,
          thumbnail_url: form.thumbnail_url,
          duration_seconds: form.duration_seconds,
          published: form.published,
          featured: form.featured,
          display_order: form.display_order,
        });
        if (thumbnailFile) await videoGalleryApi.uploadThumbnail(editing.id, thumbnailFile);
      } else if (form.source_type === "upload") {
        if (!videoFile) throw new Error("Choose an MP4 or WebM video file.");
        const body = new FormData();
        body.set("title", form.title);
        body.set("description", form.description);
        body.set("category", form.category);
        body.set("published", String(form.published));
        body.set("featured", String(form.featured));
        body.set("display_order", String(form.display_order));
        if (form.duration_seconds) body.set("duration_seconds", String(form.duration_seconds));
        body.set("video_file", videoFile);
        if (thumbnailFile) body.set("thumbnail_file", thumbnailFile);
        await videoGalleryApi.upload(body, setProgress);
      } else {
        const created = await videoGalleryApi.createSocial({
          title: form.title,
          description: form.description,
          category: form.category,
          source_type: form.source_type,
          video_url: form.video_url,
          thumbnail_url: form.thumbnail_url,
          duration_seconds: form.duration_seconds,
          published: form.published,
          featured: form.featured,
          display_order: form.display_order,
        });
        if (thumbnailFile) await videoGalleryApi.uploadThumbnail(created.id, thumbnailFile);
      }
      await load();
      closeForm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this video.");
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const toggle = async (item: VideoGalleryItem, field: "published" | "featured") => {
    try {
      const updated = await videoGalleryApi.update(item.id, { [field]: !item[field] });
      setItems((current) => current.map((entry) => (entry.id === item.id ? updated : entry)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this video.");
    }
  };

  const move = async (item: VideoGalleryItem, direction: -1 | 1) => {
    const reordered = [...items];
    const index = reordered.findIndex((entry) => entry.id === item.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= reordered.length) return;
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    try {
      const updated = await Promise.all(
        reordered.map((entry, order) => videoGalleryApi.update(entry.id, { display_order: order }))
      );
      setItems(updated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reorder videos.");
    }
  };

  const remove = async (item: VideoGalleryItem) => {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    try {
      await videoGalleryApi.remove(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this video.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] uppercase tracking-[.2em] text-[#8D6A45]">Gallery Management</p>
          <h2 className="mt-1 font-editorial text-3xl">Video Gallery</h2>
          <p className="mt-2 text-sm text-[#6B5D54]">Manage salon films and social stories shown on the public website.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openForm("upload")} className="inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-4 py-2.5 text-xs text-[#F3EDE4] hover:bg-[#C6A77B] hover:text-[#252321]"><Upload size={15} /> Upload Video</button>
          <button type="button" onClick={() => openForm("youtube")} className="inline-flex items-center gap-2 rounded-full border border-[#C6A77B]/60 px-4 py-2.5 text-xs hover:bg-[#C6A77B]/20"><Plus size={15} /> Add YouTube Link</button>
          <button type="button" onClick={() => openForm("instagram")} className="inline-flex items-center gap-2 rounded-full border border-[#C6A77B]/60 px-4 py-2.5 text-xs hover:bg-[#C6A77B]/20"><Plus size={15} /> Add Instagram Link</button>
        </div>
      </div>

      {error && !formOpen && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {loading ? (
        <div className="grid min-h-48 place-items-center text-[#8D6A45]"><LoaderCircle className="animate-spin" /></div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#C6A77B]/50 bg-white/60 px-6 py-16 text-center">
          <Film className="mx-auto mb-4 text-[#C6A77B]" size={30} />
          <h3 className="font-editorial text-2xl">Your video gallery is ready</h3>
          <p className="mt-2 text-sm text-[#6B5D54]">Upload your first salon film or add a social link to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {items.map((item, index) => {
            const thumbnail = getThumbnail(item);
            return (
              <article key={item.id} className="flex flex-col gap-4 rounded-3xl border border-[#E2D8CD] bg-white/85 p-4 sm:flex-row">
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-[#E6D6D0] sm:w-44">
                  {thumbnail ? <img src={thumbnail} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[#8D6A45]"><Film /></div>}
                  <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[9px] uppercase text-white">{item.source_type}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-editorial text-xl">{item.title}</h3>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-[#8D6A45]">{item.category}</p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" disabled={index === 0} onClick={() => void move(item, -1)} aria-label="Move video up" className="rounded-lg p-2 hover:bg-[#F3EDE4] disabled:opacity-30"><ArrowUp size={15} /></button>
                      <button type="button" disabled={index === items.length - 1} onClick={() => void move(item, 1)} aria-label="Move video down" className="rounded-lg p-2 hover:bg-[#F3EDE4] disabled:opacity-30"><ArrowDown size={15} /></button>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6B5D54]">{item.description || "No description"}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => void toggle(item, "published")} className={`rounded-full px-3 py-1.5 text-[10px] ${item.published ? "bg-[#E4EFE4] text-[#2E6F40]" : "bg-[#F3EDE4] text-[#6B5D54]"}`}>
                      {item.published ? "Published" : "Draft"}
                    </button>
                    <button type="button" onClick={() => void toggle(item, "featured")} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] ${item.featured ? "bg-[#C6A77B] text-[#252321]" : "bg-[#F3EDE4] text-[#6B5D54]"}`}>
                      <Star size={11} fill={item.featured ? "currentColor" : "none"} /> Featured
                    </button>
                    <span className="ml-auto flex gap-1">
                      <button type="button" onClick={() => editItem(item)} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 hover:bg-[#F3EDE4]"><Pencil size={15} /></button>
                      <button type="button" onClick={() => void remove(item)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-[#1C1917]/70 p-3 backdrop-blur-sm sm:p-8" role="dialog" aria-modal="true" aria-label="Manage video">
          <form onSubmit={save} className="my-auto max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#F3EDE4] p-5 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[.2em] text-[#8D6A45]">{editing ? "Edit video" : "New gallery feature"}</p>
                <h2 className="mt-1 font-editorial text-2xl">{editing ? editing.title : "Add a video story"}</h2>
              </div>
              <button type="button" onClick={closeForm} aria-label="Close form" className="rounded-full p-2 hover:bg-[#E6D6D0]"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              {!editing && (
                <div className="grid grid-cols-3 rounded-full bg-white/70 p-1 text-[10px] sm:text-xs">
                  {(["upload", "youtube", "instagram"] as const).map((source) => (
                    <button key={source} type="button" onClick={() => { setForm((current) => ({ ...current, source_type: source })); setVideoFile(null); }} className={`rounded-full px-2 py-2 capitalize ${form.source_type === source ? "bg-[#3D302C] text-white" : "text-[#6B5D54]"}`}>
                      {source === "upload" ? "Upload video" : source === "youtube" ? "YouTube link" : "Instagram link"}
                    </button>
                  ))}
                </div>
              )}
              <label className="block space-y-1.5 text-xs">
                <span>Video title</span>
                <input required minLength={2} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span>Description</span>
                <textarea rows={3} maxLength={4000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full resize-y rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span>Category</span>
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as VideoCategory })} className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm">
                  {VIDEO_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              {form.source_type === "upload" ? (
                <div className="space-y-3">
                  {editing ? (
                    <p className="rounded-xl bg-white/70 p-3 text-xs text-[#6B5D54]">To replace the video file, delete this entry and upload the new file.</p>
                  ) : (
                    <>
                      <label className="block space-y-2 text-xs">
                        <span>MP4 or WebM video file</span>
                        <input required type="file" accept="video/mp4,video/webm,.mp4,.webm" onChange={(event) => { const selected = event.target.files?.[0] || null; setVideoFile(selected); if (videoPreviewRef.current) URL.revokeObjectURL(videoPreviewRef.current); videoPreviewRef.current = selected ? URL.createObjectURL(selected) : null; }} className="block w-full rounded-xl border border-dashed border-[#C6A77B] bg-white px-4 py-3 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-[#3D302C] file:px-3 file:py-2 file:text-white" />
                      </label>
                      {videoFile && videoPreviewRef.current && <video controls src={videoPreviewRef.current} onLoadedMetadata={(event) => setForm((current) => ({ ...current, duration_seconds: Math.round(event.currentTarget.duration) || null }))} className="max-h-56 w-full rounded-xl bg-black" />}
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block space-y-1.5 text-xs">
                    <span className="inline-flex items-center gap-2"><Link2 size={13} /> {form.source_type === "youtube" ? "YouTube video URL" : "Instagram Reel or video URL"}</span>
                    <input required type="url" value={form.video_url} onChange={(event) => setForm({ ...form, video_url: event.target.value })} placeholder={form.source_type === "youtube" ? "https://youtu.be/…" : "https://www.instagram.com/reel/…"} className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
                  </label>
                  {form.source_type === "youtube" && youtubeVideoId(form.video_url) && <img src={`https://img.youtube.com/vi/${youtubeVideoId(form.video_url)}/hqdefault.jpg`} alt="YouTube video preview" className="aspect-video max-h-44 rounded-xl object-cover" />}
                  {form.source_type === "instagram" && <p className="text-[11px] leading-relaxed text-[#6B5D54]">Instagram reels are displayed as an Instagram embed with a direct “Watch on Instagram” link. They are not treated as uploaded video files.</p>}
                </div>
              )}
              <label className="block space-y-2 text-xs">
                <span>Upload thumbnail image (optional, JPG/PNG/WebP)</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} className="block w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-xs" />
              </label>
              {thumbnailPreviewUrl && <img src={thumbnailPreviewUrl} alt="Thumbnail preview" className="aspect-video max-h-36 rounded-xl object-cover" />}
              <label className="block space-y-1.5 text-xs">
                <span>Thumbnail URL (optional for social videos)</span>
                <input type="url" value={form.thumbnail_url} onChange={(event) => setForm({ ...form, thumbnail_url: event.target.value })} placeholder="https://…" className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm outline-none focus:border-[#C6A77B]" />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span>Display order</span>
                <input type="number" min={0} value={form.display_order} onChange={(event) => setForm({ ...form, display_order: Math.max(0, Number(event.target.value)) })} className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm" />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span>Duration in seconds (optional)</span>
                <input type="number" min={1} value={form.duration_seconds || ""} onChange={(event) => setForm({ ...form, duration_seconds: event.target.value ? Number(event.target.value) : null })} className="w-full rounded-xl border border-[#DDD2C6] bg-white px-4 py-3 text-sm" />
              </label>
              <div className="flex flex-wrap gap-5 text-xs">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /> Publish publicly</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} /> Feature this video</label>
              </div>
              {progress !== null && <div className="space-y-1.5"><div className="flex justify-between text-[10px]"><span>Uploading video…</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#DDD2C6]"><div className="h-full bg-[#C6A77B] transition-all" style={{ width: `${progress}%` }} /></div></div>}
              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-800">{error}</p>}
              <div className="flex justify-end gap-3 border-t border-[#DDD2C6] pt-5">
                <button type="button" onClick={closeForm} className="rounded-full px-5 py-2.5 text-xs hover:bg-white">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-6 py-2.5 text-xs text-[#F3EDE4] hover:bg-[#C6A77B] hover:text-[#252321] disabled:opacity-60">
                  {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}
                  {saving ? "Saving…" : editing ? "Save changes" : "Add to gallery"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
