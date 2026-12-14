import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Clock, Search } from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useLanguage } from "../context/LanguageContext";
import { translateCategory, translateServiceDescription, translateServiceName } from "../i18n/translations";
import { api } from "../lib/api";
import type { Service } from "../types/salon";

const WOMEN_CATEGORIES = ["All", "Hair", "Skin", "Nails", "Makeup"];
const MEN_CATEGORIES = ["All", "Hair Services", "Beard & Grooming", "Skin & Facial", "Premium Packages"];
const ALL_CATEGORIES = [
  "All",
  "Hair",
  "Skin",
  "Nails",
  "Makeup",
  "Hair Services",
  "Beard & Grooming",
  "Skin & Facial",
  "Premium Packages",
];

export function ServicesPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialExp = searchParams.get("experience");
  const [experience, setExperience] = useState<"all" | "women" | "men">(
    initialExp === "women" || initialExp === "men" ? initialExp : "women"
  );
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const expParam = searchParams.get("experience");
    if (expParam === "women" || expParam === "men" || expParam === "all") {
      setExperience(expParam);
      setCategory("All");
    }
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    api
      .getServices(undefined, true, experience === "all" ? undefined : experience)
      .then(setServices)
      .finally(() => setLoading(false));
  }, [experience]);

  const categories =
    experience === "women"
      ? WOMEN_CATEGORIES
      : experience === "men"
      ? MEN_CATEGORIES
      : ALL_CATEGORIES;

  const filtered = useMemo(() => {
    return services.filter((s) => {
      const catMatch = category === "All" || s.category.toLowerCase() === category.toLowerCase();
      const q = query.trim().toLowerCase();
      const textMatch =
        !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [services, category, query]);

  const switchExperience = (next: "all" | "women" | "men") => {
    setExperience(next);
    setCategory("All");
    setSearchParams({ experience: next });
  };

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 animate-editorial-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
            {t.servicesPage.eyebrow}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#252321]">
            {experience === "men"
              ? t.servicesPage.titleMen
              : experience === "women"
              ? t.servicesPage.titleWomen
              : t.servicesPage.titleAll}
          </h1>
          <p className="text-base text-[#3D302C]/80">
            {t.servicesPage.subtitle}
          </p>
        </div>

        {/* Unisex Experience Switcher */}
        <div className="inline-flex flex-wrap gap-2 bg-[#FAF7F2] border border-[#3D302C]/15 p-1.5 rounded-full self-start">
          {[
            { id: "women", label: t.servicesPage.expWomen },
            { id: "men", label: t.servicesPage.expMen },
            { id: "all", label: t.servicesPage.expAll },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => switchExperience(opt.id as "all" | "women" | "men")}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                experience === opt.id
                  ? "bg-[#252321] text-[#F3EDE4]"
                  : "text-[#3D302C]/75 hover:text-[#252321]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#3D302C]/15 mb-10">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                category === cat
                  ? "bg-[#252321] text-[#F3EDE4]"
                  : "bg-[#FAF7F2] border border-[#3D302C]/12 text-[#3D302C]/80 hover:bg-[#E6D6D0]/60 hover:text-[#252321]"
              }`}
            >
              {translateCategory(cat, lang)}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#C6A77B] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.searchTreatments}
            className="w-full bg-white border border-[#3D302C]/15 rounded-full pl-11 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#C6A77B]"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 rounded-2xl bg-[#FAF7F2] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-[#FAF7F2] rounded-3xl border border-[#3D302C]/12">
          <p className="font-editorial text-2xl text-[#252321]">{t.common.noTreatmentsMatch}</p>
          <p className="text-sm text-[#3D302C]/75 mt-2">{t.common.clearSearchHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((service) => {
            const isMen = service.gender === "men";
            const displayName = translateServiceName(service.name, lang);
            const displayDesc = translateServiceDescription(service.name, service.description, lang);
            return (
              <div
                key={service.id}
                className={`rounded-3xl border overflow-hidden editorial-card-hover flex flex-col ${
                  isMen
                    ? "bg-[#252321] text-[#F3EDE4] border-[#C6A77B]/30"
                    : "bg-[#FAF7F2] text-[#252321] border-[#3D302C]/12"
                }`}
              >
                <Link to={`/services/${service.id}`} className="block aspect-[16/11] overflow-hidden bg-[#3D302C]/20">
                  <img
                    src={service.image_url || (isMen ? "/images/men-haircut.jpg" : "/images/service-hair.jpg")}
                    alt={displayName}
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </Link>
                <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#C6A77B] font-semibold">
                      <span>{translateCategory(service.category, lang)}</span>
                      <span className={`flex items-center gap-1 ${isMen ? "text-[#F3EDE4]/70" : "text-[#3D302C]/70"}`}>
                        <Clock className="w-3.5 h-3.5 text-[#C6A77B]" />
                        {service.duration_minutes} {t.home.minSuffix}
                      </span>
                    </div>
                    <Link to={`/services/${service.id}`}>
                      <h2
                        className={`font-editorial text-2xl font-medium mt-2 transition-colors ${
                          isMen ? "text-[#F3EDE4] hover:text-[#C6A77B]" : "text-[#252321] hover:text-[#3D302C]"
                        }`}
                      >
                        {displayName}
                      </h2>
                    </Link>
                    <p className={`text-sm mt-2.5 leading-relaxed ${isMen ? "text-[#F3EDE4]/75" : "text-[#3D302C]/75"}`}>
                      {displayDesc}
                    </p>
                  </div>

                  <div
                    className={`pt-4 border-t flex items-center justify-between gap-3 ${
                      isMen ? "border-[#F3EDE4]/10" : "border-[#3D302C]/10"
                    }`}
                  >
                    <span className="font-editorial text-xl">
                      {formatCurrency(service.price)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/services/${service.id}`}
                        className={`text-xs uppercase tracking-[0.12em] px-4 py-2 rounded-full border transition-colors ${
                          isMen
                            ? "border-[#F3EDE4]/25 text-[#F3EDE4]/80 hover:border-[#C6A77B]"
                            : "border-[#3D302C]/20 text-[#3D302C] hover:border-[#C6A77B]"
                        }`}
                      >
                        {t.common.details}
                      </Link>
                      <Link
                        to={`/book?experience=${isMen ? "men" : "women"}&service=${service.id}`}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] px-5 py-2.5 rounded-full transition-colors ${
                          isMen
                            ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                            : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                        }`}
                      >
                        {t.home.book} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
