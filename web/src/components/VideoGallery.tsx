import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock3, ExternalLink, Play, Sparkles, X } from "lucide-react";
import { api } from "../lib/api";
import type { VideoGalleryItem } from "../types/salon";

const CATEGORIES = [
  "All Videos",
  "Men's Transformations",
  "Women's Transformations",
  "Hair Styling",
  "Hair Colouring",
  "Beard & Grooming",
  "Salon Experience",
  "Offers & Promotions",
];
const PAGE_SIZE = 12;

function formatDuration(seconds: number | null) {
  if (!seconds) return "";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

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

function VideoPlayer({ video }: { video: VideoGalleryItem }) {
  if (video.source_type === "upload") {
    return (
      <video
        src={api.resolveMediaUrl(video.video_url)}
        controls
        autoPlay
        playsInline
        className="w-full aspect-video bg-black"
      />
    );
  }
  if (video.source_type === "youtube") {
    const id = youtubeId(video.video_url);
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={video.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        className="w-full aspect-video bg-black"
      />
    );
  }
  return (
    <div className="bg-[#1C1917]">
      <iframe
        src={`${video.video_url.replace(/\/+$/, "")}/embed`}
        title={`${video.title} on Instagram`}
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        className="mx-auto w-full max-w-[540px] aspect-[4/5]"
      />
      <a
        href={video.video_url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 px-5 py-4 text-sm text-[#F3EDE4] hover:text-[#C6A77B]"
      >
        <ExternalLink className="w-4 h-4" /> Watch on Instagram
      </a>
    </div>
  );
}

export function VideoGallery() {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [videos, setVideos] = useState<VideoGalleryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<VideoGalleryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadVideos = async (reset = false) => {
    const offset = reset ? 0 : videos.length;
    if (reset) {
      setLoading(true);
      setVideos([]);
      setTotal(0);
    }
    else setLoadingMore(true);
    setError("");
    try {
      const page = await api.getPublicVideos(category, offset, PAGE_SIZE);
      setVideos((current) => reset ? page.items : [...current, ...page.items]);
      setTotal(page.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The video gallery could not be loaded.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadVideos(true);
  }, [category]);

  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [selected]);

  const related = useMemo(
    () => videos.filter((video) => video.id !== selected?.id && video.category === selected?.category).slice(0, 3),
    [videos, selected]
  );

  const thumbnailFor = (video: VideoGalleryItem) => {
    if (video.thumbnail_url) return api.resolveMediaUrl(video.thumbnail_url);
    if (video.source_type === "youtube") {
      const id = youtubeId(video.video_url);
      return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
    }
    return "";
  };

  return (
    <div className="space-y-9">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div className="max-w-xl space-y-3">
          <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#C6A77B] font-semibold">
            <span className="w-8 h-px bg-[#C6A77B]" /> The LUMIÈRE Edit
          </p>
          <h3 className="font-editorial text-3xl sm:text-4xl text-[#F3EDE4]">A little more than a before & after.</h3>
          <p className="text-sm leading-relaxed text-[#F3EDE4]/65">
            Step inside the atelier, meet the craft, and discover the details behind every transformation.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#C6A77B] uppercase tracking-[0.16em]">
          <Sparkles className="w-4 h-4" /> {total} {total === 1 ? "film" : "films"}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Video categories">
        {CATEGORIES.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={category === item}
            key={item}
            onClick={() => setCategory(item)}
            className={`shrink-0 rounded-full px-4 py-2.5 text-[10px] sm:text-xs uppercase tracking-[0.12em] transition-colors ${
              category === item ? "bg-[#C6A77B] text-[#252321]" : "bg-[#252321]/65 text-[#F3EDE4]/75 hover:bg-[#C6A77B]/20"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-300/30 bg-red-950/25 p-5 text-sm text-red-100">
          <p>{error}</p>
          <button type="button" onClick={() => void loadVideos(true)} className="mt-3 underline underline-offset-4">Try again</button>
        </div>
      )}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="aspect-[4/3] animate-pulse rounded-3xl bg-[#F3EDE4]/10" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        error ? null : (
          <div className="rounded-[2rem] border border-[#C6A77B]/20 bg-[#252321]/55 px-6 py-16 text-center">
            <Play className="mx-auto h-8 w-8 text-[#C6A77B]" />
            <h4 className="mt-4 font-editorial text-2xl text-[#F3EDE4]">The next story is being styled.</h4>
            <p className="mt-2 text-sm text-[#F3EDE4]/60">There are no published videos in this collection just yet.</p>
          </div>
        )
      ) : (
        <div className="columns-1 gap-6 sm:columns-2 xl:columns-3">
          {videos.map((video) => {
            const thumbnail = thumbnailFor(video);
            return (
              <button
                type="button"
                key={video.id}
                onClick={() => setSelected(video)}
                aria-label={`Play ${video.title}`}
                className="group relative mb-6 block w-full break-inside-avoid overflow-hidden rounded-[1.65rem] border border-[#C6A77B]/20 bg-[#252321] text-left editorial-card-hover"
              >
                <div className="relative min-h-56 overflow-hidden bg-gradient-to-br from-[#5A4540] via-[#3D302C] to-[#252321]">
                  {thumbnail && (
                    <img
                      src={thumbnail}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  )}
                  {!thumbnail && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_55%_45%,rgba(198,167,123,.22),transparent_58%)]">
                      <span className="font-editorial text-5xl text-[#F3EDE4]/20">L.</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/10 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#1C1917]/60 px-3 py-1.5 text-[9px] uppercase tracking-[0.16em] text-[#F3EDE4] backdrop-blur-md">
                    {video.category}
                  </span>
                  {video.featured && (
                    <span className="absolute right-4 top-4 rounded-full bg-[#C6A77B] px-3 py-1.5 text-[9px] uppercase tracking-[0.16em] text-[#252321]">
                      Featured
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="grid h-14 w-14 place-items-center rounded-full border border-white/70 bg-[#F3EDE4]/15 text-white shadow-xl backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:bg-[#C6A77B] group-hover:text-[#252321]">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </span>
                  {video.duration_seconds && (
                    <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[11px] text-white">
                      <Clock3 className="h-3 w-3" /> {formatDuration(video.duration_seconds)}
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-5">
                  <h4 className="font-editorial text-xl text-[#F3EDE4] group-hover:text-[#C6A77B] transition-colors">{video.title}</h4>
                  <p className="line-clamp-2 text-sm leading-relaxed text-[#F3EDE4]/60">{video.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {videos.length < total && !loading && (
        <div className="text-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadVideos()}
            className="inline-flex items-center gap-2 rounded-full border border-[#C6A77B]/50 px-6 py-3 text-xs uppercase tracking-[0.15em] text-[#F3EDE4] hover:bg-[#C6A77B] hover:text-[#252321] disabled:opacity-50"
          >
            {loadingMore ? "Loading films…" : "Discover more"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#171412]/90 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div className="relative max-h-[94vh] w-full max-w-6xl overflow-y-auto rounded-[1.75rem] border border-[#C6A77B]/25 bg-[#F3EDE4] shadow-2xl">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close video"
              className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-[#252321]/80 text-white hover:bg-[#C6A77B] hover:text-[#252321]"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="grid lg:grid-cols-[1.5fr_1fr]">
              <div className="bg-[#1C1917]">
                <VideoPlayer video={selected} />
              </div>
              <div className="flex flex-col p-6 sm:p-9">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7B56]">{selected.category}</p>
                <h3 className="mt-3 font-editorial text-3xl text-[#3D302C]">{selected.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-[#5E554F]">{selected.description}</p>
                {selected.duration_seconds && (
                  <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#9A7B56]">
                    <Clock3 className="h-4 w-4" /> {formatDuration(selected.duration_seconds)}
                  </p>
                )}
                {selected.source_type === "instagram" && (
                  <a href={selected.video_url} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-[#3D302C] underline underline-offset-4 hover:text-[#9A7B56]">
                    <ExternalLink className="h-4 w-4" /> Watch on Instagram
                  </a>
                )}
                <Link
                  to="/book"
                  onClick={() => setSelected(null)}
                  className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#3D302C] px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F3EDE4] transition-colors hover:bg-[#C6A77B] hover:text-[#252321]"
                >
                  Book an appointment <ArrowRight className="h-4 w-4" />
                </Link>
                {related.length > 0 && (
                  <div className="mt-8 border-t border-[#DDD2C6] pt-6">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B56]">Related stories</p>
                    <div className="mt-3 space-y-2">
                      {related.map((video) => (
                        <button
                          key={video.id}
                          type="button"
                          onClick={() => setSelected(video)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm text-[#3D302C] hover:bg-[#E6D6D0]/55"
                        >
                          <span className="line-clamp-1">{video.title}</span><Play className="h-3.5 w-3.5 shrink-0 text-[#9A7B56]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
