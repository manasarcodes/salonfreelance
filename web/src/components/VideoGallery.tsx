import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Play, Video, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import {
  formatDuration,
  VIDEO_CATEGORIES,
  videoGalleryApi,
  youtubeVideoId,
  type VideoCategory,
  type VideoGalleryItem,
} from "../lib/videoGalleryApi";

const COPY = {
  en: {
    all: "All Videos",
    categoryList: "Video categories",
    category: {
      "Men's Transformations": "Men's Transformations",
      "Women's Transformations": "Women's Transformations",
      "Hair Styling": "Hair Styling",
      "Hair Colouring": "Hair Colouring",
      "Beard & Grooming": "Beard & Grooming",
      "Salon Experience": "Salon Experience",
      "Offers & Promotions": "Offers & Promotions",
    },
    loading: "Curating the latest atelier stories…",
    emptyTitle: "A new story is taking shape",
    emptyDescription: "Published salon films will appear here.",
    loadMore: "Discover more",
    related: "More atelier stories",
    book: "Book an appointment",
    watchInstagram: "Watch on Instagram",
    watchYouTube: "Watch on YouTube",
    featured: "Featured",
    instagramNote: "Instagram videos are shown through the official embed where available.",
    close: "Close video",
    error: "We couldn’t load the video gallery.",
  },
  kn: {
    all: "ಎಲ್ಲಾ ವೀಡಿಯೊಗಳು",
    categoryList: "ವೀಡಿಯೊ ವರ್ಗಗಳು",
    category: {
      "Men's Transformations": "ಪುರುಷರ ರೂಪಾಂತರಗಳು",
      "Women's Transformations": "ಮಹಿಳೆಯರ ರೂಪಾಂತರಗಳು",
      "Hair Styling": "ಕೇಶ ವಿನ್ಯಾಸ",
      "Hair Colouring": "ಕೂದಲು ಬಣ್ಣ",
      "Beard & Grooming": "ಗಡ್ಡ ಮತ್ತು ಗ್ರೂಮಿಂಗ್",
      "Salon Experience": "ಸಲೂನ್ ಅನುಭವ",
      "Offers & Promotions": "ಆಫರ್‌ಗಳು ಮತ್ತು ಪ್ರಚಾರಗಳು",
    },
    loading: "ಇತ್ತೀಚಿನ ಸಲೂನ್ ಕಥೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ…",
    emptyTitle: "ಹೊಸ ಕಥೆ ರೂಪುಗೊಳ್ಳುತ್ತಿದೆ",
    emptyDescription: "ಪ್ರಕಟಿತ ಸಲೂನ್ ವೀಡಿಯೊಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    loadMore: "ಇನ್ನಷ್ಟು ನೋಡಿ",
    related: "ಇನ್ನಷ್ಟು ಸಲೂನ್ ಕಥೆಗಳು",
    book: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
    watchInstagram: "Instagram ನಲ್ಲಿ ವೀಕ್ಷಿಸಿ",
    watchYouTube: "YouTube ನಲ್ಲಿ ವೀಕ್ಷಿಸಿ",
    featured: "ವಿಶೇಷ",
    instagramNote: "ಲಭ್ಯವಿದ್ದಲ್ಲಿ Instagram ನ ಅಧಿಕೃತ ಎಂಬೆಡ್ ಮೂಲಕ ವೀಡಿಯೊ ತೋರಿಸಲಾಗುತ್ತದೆ.",
    close: "ವೀಡಿಯೊ ಮುಚ್ಚಿ",
    error: "ವೀಡಿಯೊ ಗ್ಯಾಲರಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
  },
};

function thumbnailFor(item: VideoGalleryItem): string {
  if (item.thumbnail_url) return item.thumbnail_url;
  const id = item.source_type === "youtube" ? youtubeVideoId(item.video_url) : null;
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}

function VideoPlayer({ item, copy }: { item: VideoGalleryItem; copy: (typeof COPY)["en"] }) {
  const [failed, setFailed] = useState(false);
  const youtubeId = item.source_type === "youtube" ? youtubeVideoId(item.video_url) : null;
  const instagramPath = (() => {
    try {
      return new URL(item.video_url).pathname.replace(/\/$/, "");
    } catch {
      return "";
    }
  })();

  if (item.source_type === "upload") {
    return <video className="w-full aspect-video bg-black" src={item.video_url} controls autoPlay playsInline />;
  }
  if (item.source_type === "youtube" && youtubeId) {
    return (
      <iframe
        className="w-full aspect-video bg-black"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1`}
        title={item.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    );
  }
  if (item.source_type === "instagram") {
    return (
      <div className="space-y-3">
        {!failed && instagramPath && (
          <iframe
            className="w-full min-h-[480px] bg-white"
            src={`https://www.instagram.com${instagramPath}/embed`}
            title={item.title}
            onError={() => setFailed(true)}
            allowFullScreen
          />
        )}
        <p className="text-xs text-[#6B5D54]">{copy.instagramNote}</p>
        <a
          href={item.video_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-5 py-3 text-xs uppercase tracking-wider text-[#F3EDE4]"
        >
          {copy.watchInstagram} <ArrowRight size={14} />
        </a>
      </div>
    );
  }
  return <p className="p-8 text-sm">This video source is unavailable.</p>;
}

export function VideoGallery() {
  const { isKn } = useLanguage();
  const copy = COPY[isKn ? "kn" : "en"];
  const [category, setCategory] = useState<VideoCategory | "All">("All");
  const [items, setItems] = useState<VideoGalleryItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<VideoGalleryItem | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setItems([]);
    setPage(1);
    videoGalleryApi
      .publicList(1, category === "All" ? undefined : category, controller.signal)
      .then((result) => {
        setItems(result);
        setHasMore(result.length === 12);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : copy.error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [category, copy.error]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [selected]);

  const related = useMemo(
    () => items.filter((item) => item.id !== selected?.id).slice(0, 3),
    [items, selected]
  );

  const loadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    setError("");
    try {
      const next = await videoGalleryApi.publicList(nextPage, category === "All" ? undefined : category);
      setItems((current) => [...current, ...next]);
      setPage(nextPage);
      setHasMore(next.length === 12);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-9">
      <div className="flex flex-wrap gap-2" role="group" aria-label={copy.categoryList}>
        <button
          type="button"
          onClick={() => setCategory("All")}
          className={`rounded-full px-4 py-2 text-[10px] sm:text-xs uppercase tracking-wider transition-colors ${
            category === "All" ? "bg-[#C6A77B] text-[#252321]" : "bg-[#252321]/60 text-[#F3EDE4]/80 hover:bg-[#252321]"
          }`}
        >
          {copy.all}
        </button>
        {VIDEO_CATEGORIES.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => setCategory(item)}
            className={`rounded-full px-4 py-2 text-[10px] sm:text-xs uppercase tracking-wider transition-colors ${
              category === item ? "bg-[#C6A77B] text-[#252321]" : "bg-[#252321]/60 text-[#F3EDE4]/80 hover:bg-[#252321]"
            }`}
          >
            {copy.category[item]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-[#F3EDE4]/65">{copy.loading}</div>
      ) : error && items.length === 0 ? (
        <div className="py-20 text-center text-sm text-[#F3EDE4]/75">{error || copy.error}</div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-[#C6A77B]/20 bg-[#252321]/60 px-6 py-16 text-center">
          <Video className="mx-auto mb-4 text-[#C6A77B]" size={28} />
          <h3 className="font-editorial text-2xl">{copy.emptyTitle}</h3>
          <p className="mt-2 text-sm text-[#F3EDE4]/65">{copy.emptyDescription}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const thumbnail = thumbnailFor(item);
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelected(item)}
                className="group overflow-hidden rounded-[24px] border border-[#C6A77B]/20 bg-[#252321] text-left transition duration-500 hover:-translate-y-1 hover:border-[#C6A77B]/60 hover:shadow-2xl"
              >
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#E6D6D0]">
                  {thumbnail ? (
                    <img src={thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  ) : (
                    <span className="grid h-full place-items-center bg-gradient-to-br from-[#E6D6D0] to-[#C6A77B]/70 text-[#3D302C]">
                      <Video size={36} strokeWidth={1.2} />
                    </span>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-[#252321]/15 transition group-hover:bg-[#252321]/35">
                    <span className="grid h-14 w-14 place-items-center rounded-full border border-white/75 bg-[#252321]/55 text-white backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-[#C6A77B] group-hover:text-[#252321]">
                      <Play size={20} fill="currentColor" className="ml-1" />
                    </span>
                  </span>
                  {item.duration_seconds && (
                    <span className="absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 text-[11px] text-white">
                      {formatDuration(item.duration_seconds)}
                    </span>
                  )}
                  {item.featured && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#C6A77B] px-3 py-1 text-[9px] uppercase tracking-wider text-[#252321]">
                      {copy.featured}
                    </span>
                  )}
                </span>
                <span className="block space-y-2 p-5">
                  <span className="block text-[9px] uppercase tracking-[.18em] text-[#C6A77B]">{copy.category[item.category]}</span>
                  <span className="block font-editorial text-xl text-[#F3EDE4]">{item.title}</span>
                  {item.description && (
                    <span className="line-clamp-2 block text-sm leading-relaxed text-[#F3EDE4]/65">{item.description}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {error && items.length > 0 && <p className="text-center text-sm text-rose-200">{error}</p>}
      {hasMore && !loading && (
        <div className="text-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={loadMore}
            className="rounded-full border border-[#C6A77B]/65 px-6 py-3 text-xs uppercase tracking-widest text-[#F3EDE4] transition hover:bg-[#C6A77B] hover:text-[#252321] disabled:opacity-60"
          >
            {loadingMore ? copy.loading : copy.loadMore}
          </button>
        </div>
      )}
      {selected && (
        <div
          className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#161413]/90 p-3 backdrop-blur-md sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-3xl bg-[#F3EDE4] text-[#252321] shadow-2xl">
            <div className="flex items-start justify-between gap-5 p-5 sm:px-8 sm:pt-7">
              <div>
                <p className="text-[10px] uppercase tracking-[.18em] text-[#8D6A45]">{copy.category[selected.category]}</p>
                <h2 className="mt-2 font-editorial text-2xl sm:text-3xl">{selected.title}</h2>
                {selected.description && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#5E554F]">{selected.description}</p>}
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label={copy.close} className="rounded-full p-2 hover:bg-[#E6D6D0]">
                <X size={20} />
              </button>
            </div>
            <div className="px-3 sm:px-8"><VideoPlayer item={selected} copy={copy} /></div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
              <div className="flex flex-wrap gap-3">
                {selected.source_type === "youtube" && (
                  <a href={selected.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#3D302C]/30 px-5 py-3 text-xs uppercase tracking-wider hover:bg-white/70">
                    {copy.watchYouTube}<ArrowRight size={14} />
                  </a>
                )}
                <Link to="/book" className="inline-flex items-center gap-2 rounded-full bg-[#3D302C] px-5 py-3 text-xs uppercase tracking-wider text-[#F3EDE4] hover:bg-[#C6A77B] hover:text-[#252321]">
                  {copy.book}<ArrowRight size={14} />
                </Link>
              </div>
            </div>
            {related.length > 0 && (
              <div className="border-t border-[#DDD2C6] px-5 py-5 sm:px-8">
                <h3 className="mb-3 font-editorial text-xl">{copy.related}</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {related.map((item) => (
                    <button key={item.id} type="button" onClick={() => setSelected(item)} className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-white/70">
                      <img src={thumbnailFor(item) || "/images/gallery-transform.jpg"} alt="" className="h-14 w-20 rounded-lg object-cover" />
                      <span className="line-clamp-2 text-xs">{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
