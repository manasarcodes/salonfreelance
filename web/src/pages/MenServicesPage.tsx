import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Scissors, Search, Sparkles } from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useLanguage } from "../context/LanguageContext";
import {
  CATEGORY_SUBTITLES_KN,
  translateCategory,
  translateServiceDescription,
  translateServiceName,
} from "../i18n/translations";
import { api } from "../lib/api";
import type { Service } from "../types/salon";

const MEN_CATEGORIES = [
  "All",
  "Hair Services",
  "Beard & Grooming",
  "Skin & Facial",
  "Premium Packages",
] as const;

const CATEGORY_ORDER = [
  "Hair Services",
  "Beard & Grooming",
  "Skin & Facial",
  "Premium Packages",
];

const CATEGORY_SUBTITLES: Record<string, string> = {
  "Hair Services": "Precision scissor architecture, restorative scalp rituals, and tailored colour blending.",
  "Beard & Grooming": "Straight-razor line calibration, eucalyptus hot-towel wraps, and full grooming combos.",
  "Skin & Facial": "Detoxifying charcoal facials, brightening tan removal, and clinical cellular recovery.",
  "Premium Packages": "Curated multi-ritual executive & makeover experiences in private espresso suites.",
};

export function MenServicesPage() {
  const { lang, isKn, t } = useLanguage();
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getServices(undefined, true, "men")
      .then(setServices)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      const catMatch = category === "All" || s.category.toLowerCase() === category.toLowerCase();
      const textMatch =
        !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [services, category, query]);

  const groupedSections = useMemo(() => {
    if (category !== "All" || query.trim()) {
      return [{ category, items: filtered }];
    }
    const ordered: { category: string; items: Service[] }[] = [];
    for (const cat of CATEGORY_ORDER) {
      const items = filtered.filter((s) => s.category.toLowerCase() === cat.toLowerCase());
      if (items.length) ordered.push({ category: cat, items });
    }
    const extra = filtered.filter(
      (s) => !CATEGORY_ORDER.some((c) => c.toLowerCase() === s.category.toLowerCase())
    );
    if (extra.length) ordered.push({ category: "Additional Grooming", items: extra });
    return ordered;
  }, [filtered, category, query]);

  return (
    <div className="bg-[#252321] text-[#F3EDE4] min-h-screen animate-editorial-enter">
      {/* Masculine Editorial Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#3D302C]">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.26em] text-[#C6A77B] font-semibold">
              <span className="w-8 h-px bg-[#C6A77B]" />
              {t.menServicesPage.eyebrow}
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] font-medium leading-[1.08] text-[#F3EDE4]">
              {t.menServicesPage.title1}{" "}
              <span className="italic font-normal text-[#E6D6D0]">{t.menServicesPage.title2}</span>
            </h1>

            <p className="text-base text-[#F3EDE4]/75 max-w-2xl leading-relaxed">
              {t.menServicesPage.subtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/book?experience=men"
                className="inline-flex items-center gap-2.5 bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.16em] px-7 py-3.5 rounded-full transition-colors"
              >
                {t.menServicesPage.startBooking}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services?experience=women"
                className="inline-flex items-center gap-2 border border-[#F3EDE4]/25 hover:border-[#C6A77B] text-[#F3EDE4] hover:text-[#C6A77B] text-xs font-medium uppercase tracking-[0.15em] px-6 py-3.5 rounded-full transition-colors"
              >
                {t.menServicesPage.exploreWomen}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-[#C6A77B]/35 shadow-2xl">
              <img
                src="/images/hero-men.jpg"
                alt={t.menServicesPage.imageAlt}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#252321]/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-[#252321]/85 backdrop-blur-md border border-[#C6A77B]/30 rounded-2xl px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A77B]">
                    {t.menServicesPage.tailoredMenu}
                  </p>
                  <p className="font-editorial text-base text-[#F3EDE4]">
                    {services.length || 20} {t.menServicesPage.curatedRitualsSuffix}
                  </p>
                </div>
                <Scissors className="w-5 h-5 text-[#C6A77B]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar & Service Sections */}
      <section className="max-w-[1380px] mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#3D302C]">
          <div className="flex flex-wrap gap-2">
            {MEN_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.13em] transition-colors cursor-pointer ${
                  category === cat
                    ? "bg-[#C6A77B] text-[#252321] font-semibold"
                    : "bg-[#3D302C]/55 text-[#F3EDE4]/80 hover:bg-[#3D302C] hover:text-[#F3EDE4]"
                }`}
              >
                {translateCategory(cat, lang)}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#C6A77B] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.common.searchMensPlaceholder}
              className="w-full bg-[#3D302C]/40 border border-[#C6A77B]/25 rounded-full pl-11 pr-4 py-2.5 text-sm text-[#F3EDE4] placeholder:text-[#F3EDE4]/45 focus:outline-none focus:border-[#C6A77B]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-96 rounded-3xl bg-[#3D302C]/40 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-[#3D302C]/35 rounded-3xl border border-[#C6A77B]/20 space-y-2">
            <p className="font-editorial text-2xl text-[#F3EDE4]">{t.common.noMensMatch}</p>
            <p className="text-sm text-[#F3EDE4]/70">{t.common.clearMensHint}</p>
          </div>
        ) : (
          <div className="space-y-16">
            {groupedSections.map((group) => (
              <div key={group.category} className="space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D302C] pb-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A77B] font-semibold flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      {translateCategory(group.category, lang)}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl text-[#F3EDE4] mt-1">
                      {translateCategory(group.category, lang)}
                    </h2>
                  </div>
                  {CATEGORY_SUBTITLES[group.category] && (
                    <p className="text-xs sm:text-sm text-[#F3EDE4]/65 max-w-md">
                      {isKn
                        ? CATEGORY_SUBTITLES_KN[group.category] ?? CATEGORY_SUBTITLES[group.category]
                        : CATEGORY_SUBTITLES[group.category]}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
                  {group.items.map((service) => {
                    const displayName = translateServiceName(service.name, lang);
                    const displayDesc = translateServiceDescription(service.name, service.description, lang);
                    return (
                    <div
                      key={service.id}
                      className="group bg-[#3D302C]/35 rounded-3xl border border-[#C6A77B]/20 hover:border-[#C6A77B]/75 overflow-hidden editorial-card-hover flex flex-col"
                    >
                      <Link
                        to={`/services/${service.id}`}
                        className="relative block aspect-[4/4.3] overflow-hidden bg-[#1D1B19]"
                      >
                        <img
                          src={service.image_url || "/images/men-haircut.jpg"}
                          alt={displayName}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#252321]/75 via-transparent to-transparent" />
                        <span className="absolute top-4 left-4 bg-[#252321]/90 backdrop-blur-md text-[#C6A77B] text-[10px] uppercase tracking-[0.18em] font-semibold px-3 py-1.5 rounded-full border border-[#C6A77B]/35">
                          {translateCategory(service.category, lang)}
                        </span>
                      </Link>

                      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                        <div>
                          <Link to={`/services/${service.id}`}>
                            <h3 className="font-editorial text-xl font-medium text-[#F3EDE4] group-hover:text-[#C6A77B] transition-colors">
                              {displayName}
                            </h3>
                          </Link>
                          <p className="text-sm text-[#F3EDE4]/70 mt-2 line-clamp-2 leading-relaxed">
                            {displayDesc}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-[#F3EDE4]/10 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-base font-semibold text-[#F3EDE4]">
                              {formatCurrency(service.price)}
                            </p>
                            <p className="text-xs text-[#F3EDE4]/65 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 text-[#C6A77B]" />
                              {service.duration_minutes} {t.home.minSuffix}
                            </p>
                          </div>
                          <Link
                            to={`/book?experience=men&service=${service.id}`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] px-4 py-2.5 rounded-full transition-colors whitespace-nowrap"
                          >
                            {t.common.selectService}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
