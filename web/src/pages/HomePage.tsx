import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { SALON_THEME, formatCurrency } from "../config/theme";
import { api } from "../lib/api";
import type { Review, Service, StaffMember } from "../types/salon";

const GALLERY_CATEGORIES = ["All", "Hair", "Skin", "Makeup", "Nails"];

interface CuratedServiceCard {
  key: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  price: string;
  duration: number;
  image: string;
  matchName: string;
  category: string;
}

const WOMEN_CURATED_RITUALS: CuratedServiceCard[] = [
  {
    key: "w-haircut",
    eyebrow: "Haircuts & Styling",
    title: "Signature Hair Styling",
    subtitle: "Architectural precision cut, restorative keratin mist, and luminous silk blowout tailored to your features.",
    price: "799",
    duration: 60,
    image: "/images/service-hair.jpg",
    matchName: "Signature Hair Styling",
    category: "Hair",
  },
  {
    key: "w-colour",
    eyebrow: "Colouring & Gloss",
    title: "Silk Gloss & Balayage Refresh",
    subtitle: "Ammonia-free multi-tonal dimension and mirror-shine cuticle sealing crafted for effortless grow-out.",
    price: "3299",
    duration: 120,
    image: "/images/gallery-transform.jpg",
    matchName: "Silk Gloss & Balayage Refresh",
    category: "Hair",
  },
  {
    key: "w-facial",
    eyebrow: "Facials & Botanical Spa",
    title: "Signature Facial",
    subtitle: "Clinical botanical resurfacing, lymphatic sculpting massage, and barrier-repair peptide infusion.",
    price: "1499",
    duration: 75,
    image: "/images/service-skin.jpg",
    matchName: "Signature Facial",
    category: "Skin",
  },
  {
    key: "w-makeup",
    eyebrow: "Editorial Makeup & Nails",
    title: "Party Makeup & Nail Atelier",
    subtitle: "Soft-editorial complexion artistry and translucent champagne or espresso gel manicure.",
    price: "2499",
    duration: 90,
    image: "/images/service-makeup.jpg",
    matchName: "Party Makeup",
    category: "Makeup",
  },
];

const MEN_CURATED_RITUALS: CuratedServiceCard[] = [
  {
    key: "m-cut",
    eyebrow: "Precision Haircuts",
    title: "Premium Haircut",
    subtitle: "Director-level structural consultation, bespoke scissor tapering, hot-towel scalp massage, and matte botanical styling.",
    price: "999",
    duration: 60,
    image: "/images/men-haircut.jpg",
    matchName: "Premium Haircut",
    category: "Hair Services",
  },
  {
    key: "m-beard",
    eyebrow: "Beard Styling & Grooming",
    title: "Haircut + Beard Combo",
    subtitle: "Our signature architectural haircut paired with full hot-towel beard sculpting and straight-razor contouring.",
    price: "1299",
    duration: 75,
    image: "/images/men-beard.jpg",
    matchName: "Haircut + Beard Combo",
    category: "Beard & Grooming",
  },
  {
    key: "m-facial",
    eyebrow: "Men's Facials & Spa",
    title: "Deep Cleansing Facial",
    subtitle: "Activated bamboo charcoal detox mask, ultrasonic pore clearing, and soothing azulene barrier recovery.",
    price: "1699",
    duration: 60,
    image: "/images/men-facial.jpg",
    matchName: "Deep Cleansing Facial",
    category: "Skin & Facial",
  },
  {
    key: "m-hair-treatment",
    eyebrow: "Premium Packages",
    title: "Executive Grooming Package",
    subtitle: "Premium Haircut, Beard Styling, and Express Charcoal Detox Facial engineered for boardroom & travel readiness.",
    price: "2799",
    duration: 105,
    image: "/images/hero-men.jpg",
    matchName: "Executive Grooming Package",
    category: "Premium Packages",
  },
];

export function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hoveredSide, setHoveredSide] = useState<"women" | "men" | null>(null);
  const [galleryCategory, setGalleryCategory] = useState("All");
  const [showBeforeIds, setShowBeforeIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    api.getServices().then(setServices).catch(() => {});
    api.getStaff().then(setStaff).catch(() => {});
    api.getPublicReviews(false).then(setReviews).catch(() => {});
  }, []);

  const findServiceMatch = (matchName: string) =>
    services.find((s) => s.name.toLowerCase() === matchName.toLowerCase());

  const galleryItems = useMemo(() => {
    const consented = reviews.filter((r) => r.consent_gallery && r.after_image_url);
    if (galleryCategory === "All") return consented;
    return consented.filter((r) => r.service_category.toLowerCase() === galleryCategory.toLowerCase());
  }, [reviews, galleryCategory]);

  const toggleBeforeAfter = (id: number) => {
    setShowBeforeIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const womenFlexClass =
    hoveredSide === "women"
      ? "lg:w-[55%]"
      : hoveredSide === "men"
      ? "lg:w-[45%]"
      : "lg:w-1/2";

  const menFlexClass =
    hoveredSide === "men"
      ? "lg:w-[55%]"
      : hoveredSide === "women"
      ? "lg:w-[45%]"
      : "lg:w-1/2";

  return (
    <div className="animate-editorial-enter bg-[#F3EDE4] text-[#252321]">
      {/* 1. FULL-SCREEN CINEMATIC SPLIT-SCREEN HERO */}
      <section
        aria-label="LUMIÈRE Women's and Men's Salon Experiences"
        className="relative w-full min-h-[100svh] lg:h-[100svh] lg:min-h-[720px] lg:max-h-[1040px] flex flex-col lg:flex-row overflow-hidden bg-[#252321]"
      >
        {/* LEFT SIDE — WOMEN */}
        <div
          id="women-experience"
          role="button"
          tabIndex={0}
          onMouseEnter={() => setHoveredSide("women")}
          onMouseLeave={() => setHoveredSide(null)}
          onClick={() => scrollToSection("women-services")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              scrollToSection("women-services");
            }
          }}
          className={`group relative w-full ${womenFlexClass} min-h-[76svh] sm:min-h-[82svh] lg:min-h-full lg:h-full overflow-hidden cursor-pointer transition-all duration-700 ease-out bg-[#F3EDE4]`}
        >
          <img
            src="/images/hero-women.jpg"
            alt="LUMIÈRE Women's Editorial Hair & Beauty Portrait"
            className={`absolute inset-0 w-full h-full object-cover object-top transition-transform duration-1000 ease-out ${
              hoveredSide === "women" ? "scale-[1.07]" : "scale-100 group-hover:scale-[1.06]"
            }`}
          />

          {/* Warm Ivory, Champagne & Dusty Rose Editorial Veil */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#F3EDE4] via-[#F3EDE4]/45 to-[#252321]/25 transition-opacity duration-500" />
          <div
            className={`absolute inset-0 bg-gradient-to-tr from-[#E6D6D0]/55 via-transparent to-[#C6A77B]/20 transition-opacity duration-700 ${
              hoveredSide === "women" ? "opacity-90" : "opacity-45"
            }`}
          />

          {/* Gold Hover Accent Frame */}
          <div
            className={`pointer-events-none absolute inset-4 sm:inset-6 border transition-all duration-700 ${
              hoveredSide === "women"
                ? "border-[#C6A77B]/85 opacity-100"
                : "border-[#C6A77B]/0 opacity-0 group-hover:border-[#C6A77B]/75 group-hover:opacity-100"
            }`}
          />

          <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 lg:p-14 xl:p-16 pt-28 lg:pt-32">
            <div className="max-w-lg space-y-4">
              <div className="inline-flex items-center gap-2.5">
                <span
                  className={`h-px bg-[#C6A77B] transition-all duration-500 ${
                    hoveredSide === "women" ? "w-12" : "w-7 group-hover:w-11"
                  }`}
                />
                <span className="text-[11px] uppercase tracking-[0.26em] text-[#3D302C] font-semibold">
                  Women&apos;s Sanctuary
                </span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl xl:text-[56px] font-medium tracking-tight leading-[1.06] text-[#252321]">
                Your Beauty.
                <br />
                <span className="italic font-normal text-[#3D302C]">Your Signature.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#3D302C]/90 leading-relaxed max-w-md">
                Discover a world of beauty, elegance and transformation.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-3 bg-[#252321] group-hover:bg-[#C6A77B] text-[#F3EDE4] group-hover:text-[#252321] text-[11px] font-semibold uppercase tracking-[0.18em] px-7 py-4 rounded-full shadow-lg transition-all duration-300">
                  Explore Women&apos;s Services
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE / TABLET CENTRAL BRANDING BAR */}
        <div className="lg:hidden relative z-20 bg-[#252321] border-y border-[#C6A77B]/40 py-5 px-6 text-center">
          <p className="font-editorial text-2xl tracking-[0.34em] text-[#F3EDE4]">
            {SALON_THEME.brandWordmark}
          </p>
          <p className="text-[10px] tracking-[0.28em] uppercase text-[#C6A77B] mt-1.5">
            {SALON_THEME.tagline}
          </p>
        </div>

        {/* DESKTOP CENTRAL SPLIT-SCREEN SEAM & BRANDING CREST */}
        <div
          className={`pointer-events-none hidden lg:flex flex-col items-center justify-center absolute top-0 bottom-0 z-20 -translate-x-1/2 transition-all duration-700 ease-out ${
            hoveredSide === "women"
              ? "left-[55%]"
              : hoveredSide === "men"
              ? "left-[45%]"
              : "left-1/2"
          }`}
        >
          <div className="w-px flex-1 bg-gradient-to-b from-transparent via-[#C6A77B]/70 to-[#C6A77B]/35" />
          <div className="my-3 px-6 py-4 rounded-full bg-[#252321]/80 backdrop-blur-xl border border-[#C6A77B]/55 text-center shadow-[0_20px_50px_-10px_rgba(0,0,0,0.65)]">
            <p className="font-editorial text-base xl:text-lg tracking-[0.34em] text-[#F3EDE4] pl-[0.34em]">
              {SALON_THEME.brandWordmark}
            </p>
            <p className="text-[8.5px] tracking-[0.26em] uppercase text-[#C6A77B] mt-1 whitespace-nowrap">
              {SALON_THEME.tagline}
            </p>
          </div>
          <div className="w-px flex-1 bg-gradient-to-b from-[#C6A77B]/35 via-[#C6A77B]/70 to-transparent" />
        </div>

        {/* RIGHT SIDE — MEN */}
        <div
          id="men-experience"
          role="button"
          tabIndex={0}
          onMouseEnter={() => setHoveredSide("men")}
          onMouseLeave={() => setHoveredSide(null)}
          onClick={() => scrollToSection("men-services")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              scrollToSection("men-services");
            }
          }}
          className={`group relative w-full ${menFlexClass} min-h-[76svh] sm:min-h-[82svh] lg:min-h-full lg:h-full overflow-hidden cursor-pointer transition-all duration-700 ease-out bg-[#252321]`}
        >
          <img
            src="/images/hero-men.jpg"
            alt="LUMIÈRE Men's Precision Haircut & Grooming Portrait"
            className={`absolute inset-0 w-full h-full object-cover object-top transition-transform duration-1000 ease-out ${
              hoveredSide === "men" ? "scale-[1.07]" : "scale-100 group-hover:scale-[1.06]"
            }`}
          />

          {/* Rich Espresso, Charcoal & Warm Bronze Editorial Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#252321] via-[#252321]/50 to-[#252321]/30 transition-opacity duration-500" />
          <div
            className={`absolute inset-0 bg-gradient-to-tl from-[#3D302C]/70 via-transparent to-[#C6A77B]/20 transition-opacity duration-700 ${
              hoveredSide === "men" ? "opacity-95" : "opacity-50"
            }`}
          />

          {/* Bronze Hover Accent Frame */}
          <div
            className={`pointer-events-none absolute inset-4 sm:inset-6 border transition-all duration-700 ${
              hoveredSide === "men"
                ? "border-[#C6A77B]/85 opacity-100"
                : "border-[#C6A77B]/0 opacity-0 group-hover:border-[#C6A77B]/75 group-hover:opacity-100"
            }`}
          />

          <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 lg:p-14 xl:p-16 pt-20 lg:pt-32">
            <div className="max-w-lg lg:ml-auto lg:text-right space-y-4">
              <div className="inline-flex items-center gap-2.5 lg:flex-row-reverse">
                <span
                  className={`h-px bg-[#C6A77B] transition-all duration-500 ${
                    hoveredSide === "men" ? "w-12" : "w-7 group-hover:w-11"
                  }`}
                />
                <span className="text-[11px] uppercase tracking-[0.26em] text-[#C6A77B] font-semibold">
                  Men&apos;s Atelier
                </span>
              </div>

              <h2 className="font-editorial text-4xl sm:text-5xl xl:text-[56px] font-medium tracking-tight leading-[1.06] text-[#F3EDE4]">
                Redefine
                <br />
                <span className="italic font-normal text-[#E6D6D0]">Your Style.</span>
              </h2>

              <p className="text-sm sm:text-base text-[#F3EDE4]/80 leading-relaxed max-w-md lg:ml-auto">
                Precision cuts. Exceptional grooming. Unmistakable confidence.
              </p>

              <div className="pt-2 flex flex-wrap items-center lg:justify-end gap-4">
                <span className="inline-flex items-center gap-3 bg-[#C6A77B] group-hover:bg-[#F3EDE4] text-[#252321] text-[11px] font-semibold uppercase tracking-[0.18em] px-7 py-4 rounded-full shadow-lg transition-all duration-300">
                  Explore Men&apos;s Services
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OUR PHILOSOPHY — "More Than a Salon. A Personal Expression." */}
      <section id="about" className="relative bg-[#F3EDE4] border-b border-[#3D302C]/10 py-20 lg:py-28">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.24em] text-[#3D302C] font-medium">
                <span className="w-8 h-px bg-[#C6A77B]" />
                Our Philosophy
              </div>

              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[46px] font-medium text-[#252321] leading-[1.12]">
                More Than a Salon.{" "}
                <span className="italic font-normal text-[#3D302C]">A Personal Expression.</span>
              </h2>

              <p className="text-base text-[#3D302C]/80 leading-relaxed">
                LUMIÈRE was conceived as a calm architectural sanctuary where women&apos;s couture hair &amp; dermal rituals and men&apos;s bespoke grooming coexist with equal reverence.
              </p>

              <div className="relative rounded-3xl overflow-hidden border border-[#3D302C]/12 shadow-xl aspect-[4/3]">
                <img
                  src="/images/hero-editorial.jpg"
                  alt="Maison Lumière private sanctuary"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#252321]/70 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 bg-[#F3EDE4]/92 backdrop-blur-md border border-[#C6A77B]/40 rounded-2xl px-5 py-3.5">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D302C] font-semibold">
                      Bespoke Diagnostics
                    </p>
                    <p className="font-editorial text-base text-[#252321]">
                      Tailored to your hair, skin &amp; lifestyle
                    </p>
                  </div>
                  <Link
                    to="/consultation"
                    className="shrink-0 w-10 h-10 rounded-full bg-[#252321] text-[#F3EDE4] flex items-center justify-center hover:bg-[#C6A77B] hover:text-[#252321] transition-colors"
                    aria-label="Take personal consultation quiz"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {SALON_THEME.whyChooseUs.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className={`rounded-3xl p-8 space-y-3 border editorial-card-hover ${
                    idx === 1
                      ? "bg-[#E6D6D0]/55 border-[#C6A77B]/35"
                      : idx === 2
                      ? "bg-[#252321] text-[#F3EDE4] border-[#3D302C]"
                      : "bg-[#FAF7F2] border-[#3D302C]/12"
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A77B] font-semibold">
                    {pillar.eyebrow}
                  </p>
                  <h3
                    className={`font-editorial text-2xl font-medium ${
                      idx === 2 ? "text-[#F3EDE4]" : "text-[#252321]"
                    }`}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      idx === 2 ? "text-[#F3EDE4]/75" : "text-[#3D302C]/80"
                    }`}
                  >
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. WOMEN'S SIGNATURE SERVICES */}
      <section
        id="women-services"
        className="relative bg-gradient-to-b from-[#F3EDE4] via-[#E6D6D0]/35 to-[#F3EDE4] py-20 lg:py-28 border-b border-[#3D302C]/10"
      >
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.24em] text-[#3D302C] font-semibold">
                <span className="w-8 h-px bg-[#C6A77B]" />
                For Her · Haircuts, Colouring, Styling, Facials &amp; Spa
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#252321]">
                Women&apos;s Signature Services
              </h2>
              <p className="text-sm sm:text-base text-[#3D302C]/80">
                Luminous dimensionality, silk-soft texture, and restorative dermal care delivered in warm, sun-lit suites.
              </p>
            </div>
            <Link
              to="/services?experience=women"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#252321] hover:text-[#3D302C] border-b border-[#C6A77B] pb-1.5 self-start md:self-auto"
            >
              View Complete Women&apos;s Menu <ArrowRight className="w-3.5 h-3.5 text-[#C6A77B]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {WOMEN_CURATED_RITUALS.map((item) => {
              const live = findServiceMatch(item.matchName);
              const detailHref = live ? `/services/${live.id}` : "/services?experience=women";
              const bookHref = live ? `/book?experience=women&service=${live.id}` : "/book?experience=women";
              const price = live ? live.price : item.price;
              const duration = live ? live.duration_minutes : item.duration;

              return (
                <div
                  key={item.key}
                  className="group bg-[#FAF7F2] rounded-3xl border border-[#3D302C]/12 overflow-hidden editorial-card-hover flex flex-col"
                >
                  <Link to={detailHref} className="relative block aspect-[4/4.8] overflow-hidden bg-[#E6D6D0]">
                    <img
                      src={live?.image_url || item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute top-4 left-4 bg-[#F3EDE4]/92 backdrop-blur-md text-[#252321] text-[10px] uppercase tracking-[0.18em] font-semibold px-3 py-1.5 rounded-full border border-[#C6A77B]/40">
                      {item.eyebrow}
                    </span>
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <Link to={detailHref}>
                        <h3 className="font-editorial text-xl font-medium text-[#252321] group-hover:text-[#3D302C] transition-colors">
                          {live?.name || item.title}
                        </h3>
                      </Link>
                      <p className="text-sm text-[#3D302C]/75 mt-2 line-clamp-2 leading-relaxed">
                        {live?.description || item.subtitle}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#3D302C]/10 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#252321]">
                          From {formatCurrency(price)}
                        </p>
                        <p className="text-xs text-[#3D302C]/70 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-[#C6A77B]" />
                          {duration} min
                        </p>
                      </div>
                      <Link
                        to={bookHref}
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] px-4 py-2.5 rounded-full transition-colors"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. MEN'S SIGNATURE SERVICES */}
      <section
        id="men-services"
        className="relative bg-[#252321] text-[#F3EDE4] py-20 lg:py-28 border-b border-[#3D302C]"
      >
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.24em] text-[#C6A77B] font-semibold">
                <span className="w-8 h-px bg-[#C6A77B]" />
                For Him · Precision Cuts, Beard Styling, Facials &amp; Scalp Rituals
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F3EDE4]">
                Men&apos;s Signature Services
              </h2>
              <p className="text-sm sm:text-base text-[#F3EDE4]/75">
                Architectural tailoring, hot-towel straight-razor grooming, and clinical skin recovery inside private espresso-toned suites.
              </p>
            </div>
            <Link
              to="/men-services"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A77B] hover:text-[#F3EDE4] border-b border-[#C6A77B]/60 pb-1.5 self-start md:self-auto"
            >
              Explore All 20 Men&apos;s Services <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {MEN_CURATED_RITUALS.map((item) => {
              const live = findServiceMatch(item.matchName);
              const bookHref = live ? `/book?experience=men&service=${live.id}` : "/men-services";
              const price = live ? live.price : item.price;
              const duration = live ? live.duration_minutes : item.duration;

              return (
                <div
                  key={item.key}
                  className="group bg-[#3D302C]/40 rounded-3xl border border-[#C6A77B]/20 hover:border-[#C6A77B]/70 overflow-hidden editorial-card-hover flex flex-col"
                >
                  <Link to={bookHref} className="relative block aspect-[4/4.8] overflow-hidden bg-[#1D1B19]">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#252321]/70 via-transparent to-transparent" />
                    <span className="absolute top-4 left-4 bg-[#252321]/90 backdrop-blur-md text-[#C6A77B] text-[10px] uppercase tracking-[0.18em] font-semibold px-3 py-1.5 rounded-full border border-[#C6A77B]/40">
                      {item.eyebrow}
                    </span>
                  </Link>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <Link to={bookHref}>
                        <h3 className="font-editorial text-xl font-medium text-[#F3EDE4] group-hover:text-[#C6A77B] transition-colors">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="text-sm text-[#F3EDE4]/70 mt-2 line-clamp-2 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#F3EDE4]/10 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#F3EDE4]">
                          From {formatCurrency(price)}
                        </p>
                        <p className="text-xs text-[#F3EDE4]/65 flex items-center gap-1 mt-0.5">
                          <Scissors className="w-3 h-3 text-[#C6A77B]" />
                          {duration} min
                        </p>
                      </div>
                      <Link
                        to={bookHref}
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] px-4 py-2.5 rounded-full transition-colors"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FEATURED TRANSFORMATIONS — Editorial Before & After Gallery */}
      <section id="gallery" className="bg-[#3D302C] text-[#F3EDE4] py-20 lg:py-28">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.24em] text-[#C6A77B] font-semibold">
                <span className="w-8 h-px bg-[#C6A77B]" />
                Real Client Results
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium">
                Featured Transformations
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {GALLERY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGalleryCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer ${
                    galleryCategory === cat
                      ? "bg-[#C6A77B] text-[#252321]"
                      : "bg-[#252321]/60 text-[#F3EDE4]/80 hover:text-[#F3EDE4]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {galleryItems.map((item) => {
              const showingBefore = !!showBeforeIds[item.id];
              const imgSrc =
                showingBefore && item.before_image_url ? item.before_image_url : item.after_image_url;
              return (
                <div
                  key={item.id}
                  className="bg-[#252321] border border-[#C6A77B]/20 rounded-3xl overflow-hidden flex flex-col editorial-card-hover"
                >
                  <div className="relative aspect-[4/4.3] overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={`${item.service_category} transformation`}
                      className="w-full h-full object-cover transition-all duration-500"
                    />
                    <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-[#252321]/85 backdrop-blur-md text-[#F3EDE4] text-[10px] uppercase tracking-[0.15em] px-3 py-1.5 rounded-full border border-[#C6A77B]/40">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#C6A77B]" />
                      Client Consent Verified
                    </div>
                    {item.before_image_url && item.before_image_url !== item.after_image_url && (
                      <button
                        type="button"
                        onClick={() => toggleBeforeAfter(item.id)}
                        className="absolute bottom-4 right-4 bg-[#F3EDE4] text-[#252321] text-[11px] font-semibold uppercase tracking-[0.12em] px-3.5 py-1.5 rounded-full shadow hover:bg-[#C6A77B] transition-colors cursor-pointer"
                      >
                        {showingBefore ? "View After" : "Compare Before"}
                      </button>
                    )}
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#C6A77B] uppercase tracking-[0.16em]">
                      <span>{item.service_category} Ritual</span>
                      <span>{showingBefore ? "Before" : "After"}</span>
                    </div>
                    <p className="text-sm text-[#F3EDE4]/85 leading-relaxed line-clamp-2">
                      “{item.comment}”
                    </p>
                    <p className="text-xs text-[#F3EDE4]/55 pt-1">— {item.customer_name}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. MEET OUR EXPERTS — Male & Female Master Stylists */}
      <section id="experts" className="max-w-[1380px] mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
          <p className="text-xs uppercase tracking-[0.24em] text-[#3D302C] font-semibold">
            Women&apos;s &amp; Men&apos;s Master Directors
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#252321]">
            Meet Our Experts
          </h2>
          <p className="text-sm sm:text-base text-[#3D302C]/75">
            Reserve directly with our senior female and male stylists, colourists, and dermal therapists.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {staff.map((member) => (
            <div
              key={member.id}
              className="bg-[#FAF7F2] border border-[#3D302C]/12 rounded-3xl overflow-hidden editorial-card-hover flex flex-col"
            >
              <div className="aspect-[4/4.6] overflow-hidden bg-[#E6D6D0]/50">
                <img
                  src={member.avatar_url || "/images/stylist-1.jpg"}
                  alt={member.name}
                  className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A77B] font-semibold">
                    {member.specialty}
                  </p>
                  <h3 className="font-editorial text-2xl font-medium text-[#252321] mt-1">
                    {member.name}
                  </h3>
                  <p className="text-sm text-[#3D302C]/75 mt-2.5 leading-relaxed">{member.bio}</p>
                </div>

                <Link
                  to={`/book?stylist=${member.id}`}
                  className="inline-flex items-center justify-center gap-2 w-full bg-[#252321] text-[#F3EDE4] hover:bg-[#C6A77B] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.15em] py-3.5 rounded-full transition-colors duration-300"
                >
                  Book with {member.name.split(" ")[0]}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. CLIENT TESTIMONIALS */}
      <section className="bg-[#E6D6D0]/45 border-y border-[#3D302C]/10 py-20 lg:py-24">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-[#3D302C] font-semibold">
                Verified Guest Reflections
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#252321] mt-2">
                Words from Our Guests
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-sm text-[#3D302C]">
              <Award className="w-4 h-4 text-[#C6A77B]" />
              <span>100% Verified Appointment Reviews</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {reviews.slice(0, 3).map((review) => (
              <div
                key={review.id}
                className="bg-[#FAF7F2] border border-[#3D302C]/12 rounded-3xl p-7 flex flex-col justify-between space-y-5 editorial-card-hover"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-[#C6A77B]">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-[#C6A77B]" />
                    ))}
                  </div>
                  <p className="font-editorial text-lg text-[#252321] leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>
                <div className="pt-4 border-t border-[#3D302C]/10 flex items-center justify-between text-xs text-[#3D302C]/75">
                  <span className="font-semibold text-[#252321]">{review.customer_name}</span>
                  <span className="inline-flex items-center gap-1 text-[#3D302C]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C6A77B]" /> Verified Visit
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. EXCLUSIVE OFFERS & LOYALTY MEMBERSHIP */}
      <section className="max-w-[1380px] mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="space-y-3 mb-12 max-w-2xl">
          <div className="inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.24em] text-[#3D302C] font-semibold">
            <span className="w-8 h-px bg-[#C6A77B]" />
            Privileges &amp; Membership
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#252321]">
            Exclusive Offers &amp; LUMIÈRE Privé
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {/* Loyalty Membership Flagship Card */}
          <div className="rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-[#252321] to-[#3D302C] text-[#F3EDE4] border border-[#C6A77B]/40 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#C6A77B] font-semibold">
                <Crown className="w-4 h-4" />
                LUMIÈRE Privé Membership
              </span>
              <h3 className="font-editorial text-3xl font-medium">
                Earn Points on Every Visit
              </h3>
              <p className="text-sm text-[#F3EDE4]/75 leading-relaxed">
                Complimentary membership across Women&apos;s &amp; Men&apos;s suites. Earn 10 loyalty points per ₹100, priority weekend slots, and seasonal birthday rituals.
              </p>
            </div>
            <Link
              to="/portal"
              className="inline-flex items-center justify-center gap-2 bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.15em] px-6 py-3.5 rounded-full transition-colors"
            >
              Join LUMIÈRE Privé
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {SALON_THEME.offers.map((offer, idx) => (
            <div
              key={offer.title}
              className={`rounded-3xl p-8 sm:p-10 flex flex-col justify-between space-y-6 border ${
                idx === 1
                  ? "bg-[#E6D6D0]/55 text-[#252321] border-[#C6A77B]/40"
                  : "bg-[#FAF7F2] text-[#252321] border-[#3D302C]/12"
              }`}
            >
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#3D302C] font-semibold">
                  <Gift className="w-3.5 h-3.5 text-[#C6A77B]" />
                  {offer.tag}
                </span>
                <h3 className="font-editorial text-3xl font-medium">{offer.title}</h3>
                <p className="text-sm text-[#3D302C]/80 leading-relaxed">{offer.subtitle}</p>
                {offer.code && (
                  <p className="inline-block text-xs tracking-[0.14em] uppercase bg-[#252321] text-[#C6A77B] px-3.5 py-1.5 rounded-full">
                    {offer.code}
                  </p>
                )}
              </div>

              <div>
                <Link
                  to={offer.ctaPath}
                  className="inline-flex items-center gap-2 bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
                >
                  {offer.ctaLabel}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. FINAL BOOKING CTA + CONCIERGE LOCATION */}
      <section className="bg-[#252321] text-[#F3EDE4] py-20 lg:py-24 border-t border-[#3D302C]">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#C6A77B] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            LUMIÈRE · {SALON_THEME.tagline}
          </div>
          <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-tight">
            Step Into Your Most{" "}
            <span className="italic font-normal text-[#E6D6D0]">Exceptional</span> Self.
          </h2>
          <p className="text-base text-[#F3EDE4]/75 max-w-2xl mx-auto leading-relaxed">
            Reserve a private women&apos;s styling &amp; skin sanctuary or a tailored men&apos;s grooming session—crafted around your schedule.
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/book"
              className="inline-flex items-center gap-2.5 bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.16em] px-8 py-4 rounded-full transition-colors shadow-xl"
            >
              Book Appointment Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/consultation"
              className="inline-flex items-center gap-2 border border-[#F3EDE4]/30 hover:border-[#C6A77B] text-[#F3EDE4] hover:text-[#C6A77B] text-xs font-medium uppercase tracking-[0.16em] px-8 py-4 rounded-full transition-colors"
            >
              Take Consultation Quiz
            </Link>
          </div>
        </div>
      </section>

      {/* Location & Contact */}
      <section id="contact" className="max-w-[1380px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
              Visit Maison Lumière
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#252321]">
              Location &amp; Concierge Hours
            </h2>

            <div className="space-y-4 text-sm text-[#3D302C]/80">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C6A77B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252321]">{SALON_THEME.contact.addressLine1}</p>
                  <p>{SALON_THEME.contact.addressLine2}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#C6A77B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#252321]">{SALON_THEME.contact.phone}</p>
                  <p>WhatsApp Concierge: {SALON_THEME.contact.whatsapp}</p>
                  <p>{SALON_THEME.contact.email}</p>
                </div>
              </div>
            </div>

            <div className="bg-[#FAF7F2] border border-[#3D302C]/12 rounded-2xl p-5 space-y-2.5">
              {SALON_THEME.contact.hours.map((row) => (
                <div key={row.days} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#252321]">{row.days}</span>
                  <span className="text-[#3D302C]/75">{row.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-3xl border border-[#3D302C]/15 bg-[#FAF7F2] overflow-hidden min-h-[360px] p-8 flex flex-col justify-between">
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "radial-gradient(#C6A77B 1px, transparent 1px), linear-gradient(to right, #DDD2C6 1px, transparent 1px), linear-gradient(to bottom, #DDD2C6 1px, transparent 1px)",
                  backgroundSize: "32px 32px",
                }}
              />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="bg-[#F3EDE4] border border-[#3D302C]/15 px-4 py-2 rounded-full text-xs font-semibold tracking-[0.12em] uppercase text-[#252321]">
                  Indiranagar Flagship Map
                </span>
                <span className="text-xs text-[#3D302C]/75 bg-[#F3EDE4]/90 px-3 py-1.5 rounded-full border border-[#3D302C]/15">
                  {SALON_THEME.contact.coordinatesLabel}
                </span>
              </div>

              <div className="relative z-10 my-auto flex flex-col items-center justify-center py-10">
                <div className="w-14 h-14 rounded-full bg-[#252321] text-[#F3EDE4] flex items-center justify-center shadow-xl ring-8 ring-[#C6A77B]/25">
                  <MapPin className="w-6 h-6 text-[#C6A77B]" />
                </div>
                <div className="mt-4 bg-[#F3EDE4] border border-[#3D302C]/15 rounded-2xl px-6 py-4 text-center shadow-md">
                  <p className="font-editorial text-lg tracking-[0.2em] text-[#252321]">
                    {SALON_THEME.brandWordmark}
                  </p>
                  <p className="text-xs text-[#3D302C]/75 mt-0.5">{SALON_THEME.contact.addressLine1}</p>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <a
                  href="https://maps.google.com/?q=100+Feet+Road+Indiranagar+Bengaluru"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold uppercase tracking-[0.14em] text-[#252321] underline underline-offset-4 hover:text-[#3D302C]"
                >
                  Open Directions in Google Maps
                </a>
                <Link
                  to="/book"
                  className="bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] px-6 py-3 rounded-full transition-colors"
                >
                  Reserve Your Suite
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
