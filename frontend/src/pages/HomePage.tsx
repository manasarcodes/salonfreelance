import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Gift,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { SALON_THEME, formatCurrency } from "../config/theme";
import { api } from "../lib/api";
import type { Review, Service, StaffMember } from "../types/salon";

const GALLERY_CATEGORIES = ["All", "Hair", "Skin", "Makeup", "Nails"];

export function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [galleryCategory, setGalleryCategory] = useState("All");
  const [showBeforeIds, setShowBeforeIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    api.getServices().then(setServices).catch(() => {});
    api.getStaff().then(setStaff).catch(() => {});
    api.getPublicReviews(false).then(setReviews).catch(() => {});
  }, []);

  // Pick one flagship service per core category (Hair, Skin, Nails, Makeup)
  const featuredServices = useMemo(() => {
    const categories = ["Hair", "Skin", "Nails", "Makeup"];
    const picked: Service[] = [];
    for (const cat of categories) {
      const match = services.find((s) => s.category.toLowerCase() === cat.toLowerCase());
      if (match) picked.push(match);
    }
    return picked.length ? picked : services.slice(0, 4);
  }, [services]);

  const galleryItems = useMemo(() => {
    const consented = reviews.filter((r) => r.consent_gallery && r.after_image_url);
    if (galleryCategory === "All") return consented;
    return consented.filter((r) => r.service_category.toLowerCase() === galleryCategory.toLowerCase());
  }, [reviews, galleryCategory]);

  const toggleBeforeAfter = (id: number) => {
    setShowBeforeIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="animate-editorial-enter">
      {/* 3. Hero Section — Asymmetrical Split Layout */}
      <section className="relative overflow-hidden border-b border-[#E6DFD5]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-8">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#F3EFE8] border border-[#E6DFD5] text-[11px] uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Private Sanctuary · Indiranagar</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.08] text-[#1C1917]">
              {SALON_THEME.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
              {SALON_THEME.heroSubcopy}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/book"
                className="inline-flex items-center gap-2.5 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-4 rounded-full transition-colors duration-300"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/consultation"
                className="inline-flex items-center gap-2 border border-[#1C1917]/30 hover:border-[#9A7B56] hover:text-[#9A7B56] text-[#1C1917] text-xs font-medium uppercase tracking-[0.14em] px-7 py-4 rounded-full transition-colors duration-300"
              >
                Take Consultation Quiz
              </Link>
            </div>

            <div className="pt-6 border-t border-[#E6DFD5] grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="font-editorial text-2xl text-[#1C1917]">4.9★</p>
                <p className="text-xs text-[#57534E] uppercase tracking-wider mt-0.5">Verified Rating</p>
              </div>
              <div>
                <p className="font-editorial text-2xl text-[#1C1917]">100%</p>
                <p className="text-xs text-[#57534E] uppercase tracking-wider mt-0.5">Autoclave Hygiene</p>
              </div>
              <div>
                <p className="font-editorial text-2xl text-[#1C1917]">1-on-1</p>
                <p className="text-xs text-[#57534E] uppercase tracking-wider mt-0.5">Tailored Rituals</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/5] rounded-[28px] overflow-hidden border border-[#E6DFD5] bg-[#F3EFE8] shadow-2xl shadow-[#1C1917]/10">
              <img
                src="/images/hero-editorial.jpg"
                alt="Luxury editorial salon portrait"
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/40 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 bg-[#FAF8F5]/92 backdrop-blur-md border border-[#E6DFD5] rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7B56] font-medium">
                    Tailored Consultation
                  </p>
                  <p className="font-editorial text-lg text-[#1C1917] mt-0.5">
                    Rituals mapped to your hair & skin profile
                  </p>
                </div>
                <Link
                  to="/consultation"
                  className="shrink-0 w-10 h-10 rounded-full bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center hover:bg-[#9A7B56] transition-colors"
                  aria-label="Open consultation quiz"
                >
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Services */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
              Curated Ritual Menu
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#1C1917]">
              Signature Treatments
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#1C1917] hover:text-[#9A7B56] border-b border-[#1C1917]/30 pb-1 self-start md:self-auto"
          >
            Explore All Services <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {featuredServices.map((service) => (
            <div
              key={service.id}
              className="group bg-white rounded-2xl border border-[#E6DFD5] overflow-hidden editorial-card-hover flex flex-col"
            >
              <Link to={`/services/${service.id}`} className="block aspect-[4/5] overflow-hidden bg-[#F3EFE8]">
                <img
                  src={service.image_url || "/images/service-hair.jpg"}
                  alt={service.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </Link>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.18em] text-[#9A7B56] font-medium">
                    {service.category}
                  </span>
                  <Link to={`/services/${service.id}`}>
                    <h3 className="font-editorial text-xl font-medium text-[#1C1917] mt-1 group-hover:text-[#9A7B56] transition-colors">
                      {service.name}
                    </h3>
                  </Link>
                  <p className="text-sm text-[#57534E] mt-2 line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E6DFD5]/80 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">
                      From {formatCurrency(service.price)}
                    </p>
                    <p className="text-xs text-[#57534E] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-[#9A7B56]" />
                      {service.duration_minutes} min
                    </p>
                  </div>
                  <Link
                    to={`/book?service=${service.id}`}
                    className="text-xs font-medium uppercase tracking-[0.12em] text-[#1C1917] hover:text-[#9A7B56] bg-[#F3EFE8] hover:bg-[#E6DFD5] px-4 py-2 rounded-full transition-colors"
                  >
                    Book
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Why Choose Us — 4 Pillars */}
      <section id="about" className="bg-[#F3EFE8] border-y border-[#E6DFD5] py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
                The Atelier Standard
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917] leading-tight">
                Why discerning clients choose our sanctuary.
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Every detail—from acoustic calm to hospital-grade sterilization—is orchestrated so you leave feeling grounded and luminous.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {SALON_THEME.whyChooseUs.map((pillar) => (
                <div
                  key={pillar.title}
                  className="bg-[#FAF8F5] border border-[#E6DFD5] rounded-2xl p-7 space-y-3 editorial-card-hover"
                >
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7B56] font-medium">
                    {pillar.eyebrow}
                  </p>
                  <h3 className="font-editorial text-xl font-medium text-[#1C1917]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{pillar.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Our Experts */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
            Master Artists & Therapists
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium text-[#1C1917]">
            Meet Our Experts
          </h2>
          <p className="text-sm sm:text-base text-[#57534E]">
            Reserve directly with your preferred specialist, or let our concierge pair you with the first available artist.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {staff.map((member) => (
            <div
              key={member.id}
              className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden editorial-card-hover flex flex-col"
            >
              <div className="aspect-[4/4.5] overflow-hidden bg-[#F3EFE8]">
                <img
                  src={member.avatar_url || "/images/stylist-1.jpg"}
                  alt={member.name}
                  className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7B56] font-medium">
                    {member.specialty}
                  </p>
                  <h3 className="font-editorial text-2xl font-medium text-[#1C1917] mt-1">
                    {member.name}
                  </h3>
                  <p className="text-sm text-[#57534E] mt-2.5 leading-relaxed">{member.bio}</p>
                </div>

                <Link
                  to={`/book?stylist=${member.id}`}
                  className="inline-flex items-center justify-center gap-2 w-full border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] py-3.5 rounded-full transition-colors duration-300"
                >
                  Book with {member.name.split(" ")[0]}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Before & After Gallery */}
      <section id="gallery" className="bg-[#1C1917] text-[#FAF8F5] py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
                Real Client Results
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium">
                Transformations Gallery
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {GALLERY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGalleryCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                    galleryCategory === cat
                      ? "bg-[#9A7B56] text-[#FAF8F5]"
                      : "bg-[#292421] text-[#E6DFD5]/80 hover:text-white"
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
                  className="bg-[#25201D] border border-[#3A332E] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/4.3] overflow-hidden">
                    <img
                      src={imgSrc}
                      alt={`${item.service_category} transformation`}
                      className="w-full h-full object-cover transition-all duration-500"
                    />
                    <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-[#1C1917]/80 backdrop-blur-md text-[#FAF8F5] text-[10px] uppercase tracking-[0.15em] px-3 py-1.5 rounded-full border border-[#9A7B56]/40">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#9A7B56]" />
                      Client Consent Verified
                    </div>
                    {item.before_image_url && item.before_image_url !== item.after_image_url && (
                      <button
                        type="button"
                        onClick={() => toggleBeforeAfter(item.id)}
                        className="absolute bottom-4 right-4 bg-[#FAF8F5] text-[#1C1917] text-[11px] font-medium uppercase tracking-[0.12em] px-3.5 py-1.5 rounded-full shadow hover:bg-[#9A7B56] hover:text-white transition-colors cursor-pointer"
                      >
                        {showingBefore ? "View After" : "Compare Before"}
                      </button>
                    )}
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#9A7B56] uppercase tracking-[0.14em]">
                      <span>{item.service_category} Ritual</span>
                      <span>{showingBefore ? "Before" : "After"}</span>
                    </div>
                    <p className="text-sm text-[#E6DFD5]/85 leading-relaxed line-clamp-2">
                      “{item.comment}”
                    </p>
                    <p className="text-xs text-[#E6DFD5]/55 pt-1">— {item.customer_name}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Customer Testimonials */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
              Client Reflections
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917] mt-2">
              Words from Our Guests
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 text-sm text-[#57534E]">
            <Award className="w-4 h-4 text-[#9A7B56]" />
            <span>100% Verified Appointment Reviews</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {reviews.slice(0, 3).map((review) => (
            <div
              key={review.id}
              className="bg-white border border-[#E6DFD5] rounded-2xl p-7 flex flex-col justify-between space-y-5 editorial-card-hover"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-[#9A7B56]">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#9A7B56]" />
                  ))}
                </div>
                <p className="font-editorial text-lg text-[#1C1917] leading-relaxed">
                  “{review.comment}”
                </p>
              </div>
              <div className="pt-4 border-t border-[#E6DFD5] flex items-center justify-between text-xs text-[#57534E]">
                <span className="font-medium text-[#1C1917]">{review.customer_name}</span>
                <span className="inline-flex items-center gap-1 text-[#9A7B56]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Visit
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Special Offers & Gift Cards */}
      <section className="bg-[#F3EFE8] border-y border-[#E6DFD5] py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {SALON_THEME.offers.map((offer, idx) => (
            <div
              key={offer.title}
              className={`rounded-3xl p-8 sm:p-10 flex flex-col justify-between space-y-6 border ${
                idx === 1
                  ? "bg-[#1C1917] text-[#FAF8F5] border-[#2E2925]"
                  : "bg-[#FAF8F5] text-[#1C1917] border-[#E6DFD5]"
              }`}
            >
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
                  <Gift className="w-3.5 h-3.5" />
                  {offer.tag}
                </span>
                <h3 className="font-editorial text-3xl font-medium">{offer.title}</h3>
                <p className={`text-sm leading-relaxed ${idx === 1 ? "text-[#E6DFD5]/80" : "text-[#57534E]"}`}>
                  {offer.subtitle}
                </p>
                {offer.code && (
                  <p className="inline-block text-xs tracking-[0.14em] uppercase bg-[#292421] text-[#9A7B56] border border-[#9A7B56]/40 px-3.5 py-1.5 rounded-full">
                    {offer.code}
                  </p>
                )}
              </div>

              <div>
                <Link
                  to={offer.ctaPath}
                  className={`inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors ${
                    idx === 1
                      ? "bg-[#9A7B56] hover:bg-[#B29169] text-[#FAF8F5]"
                      : "bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5]"
                  }`}
                >
                  {offer.ctaLabel}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Location & Contact */}
      <section id="contact" className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
              Visit Our Flagship
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
              Location & Hours
            </h2>

            <div className="space-y-4 text-sm text-[#57534E]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#9A7B56] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#1C1917]">{SALON_THEME.contact.addressLine1}</p>
                  <p>{SALON_THEME.contact.addressLine2}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#9A7B56] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#1C1917]">{SALON_THEME.contact.phone}</p>
                  <p>WhatsApp Concierge: {SALON_THEME.contact.whatsapp}</p>
                  <p>{SALON_THEME.contact.email}</p>
                </div>
              </div>
            </div>

            <div className="bg-[#F3EFE8] border border-[#E6DFD5] rounded-2xl p-5 space-y-2.5">
              {SALON_THEME.contact.hours.map((row) => (
                <div key={row.days} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#1C1917]">{row.days}</span>
                  <span className="text-[#57534E]">{row.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-3xl border border-[#E6DFD5] bg-[#F3EFE8] overflow-hidden min-h-[360px] p-8 flex flex-col justify-between">
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "radial-gradient(#9A7B56 1px, transparent 1px), linear-gradient(to right, #E6DFD5 1px, transparent 1px), linear-gradient(to bottom, #E6DFD5 1px, transparent 1px)",
                  backgroundSize: "32px 32px",
                }}
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="bg-[#FAF8F5] border border-[#E6DFD5] px-4 py-2 rounded-full text-xs font-medium tracking-[0.12em] uppercase text-[#1C1917]">
                  Indiranagar Atelier Map
                </span>
                <span className="text-xs text-[#57534E] bg-[#FAF8F5]/90 px-3 py-1.5 rounded-full border border-[#E6DFD5]">
                  {SALON_THEME.contact.coordinatesLabel}
                </span>
              </div>

              <div className="relative z-10 my-auto flex flex-col items-center justify-center py-10">
                <div className="w-14 h-14 rounded-full bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center shadow-xl ring-8 ring-[#9A7B56]/25">
                  <MapPin className="w-6 h-6 text-[#9A7B56]" />
                </div>
                <div className="mt-4 bg-[#FAF8F5] border border-[#E6DFD5] rounded-2xl px-6 py-4 text-center shadow-md">
                  <p className="font-editorial text-lg text-[#1C1917]">{SALON_THEME.brandWordmark}</p>
                  <p className="text-xs text-[#57534E] mt-0.5">{SALON_THEME.contact.addressLine1}</p>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <a
                  href="https://maps.google.com/?q=100+Feet+Road+Indiranagar+Bengaluru"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium uppercase tracking-[0.14em] text-[#1C1917] underline underline-offset-4 hover:text-[#9A7B56]"
                >
                  Open Directions in Google Maps
                </a>
                <Link
                  to="/book"
                  className="bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-6 py-3 rounded-full transition-colors"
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
