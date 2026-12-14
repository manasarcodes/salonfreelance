import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Calendar, Menu, Sparkles, User as UserIcon, X } from "lucide-react";
import { SALON_THEME } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (isHome && location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        window.setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 80);
      }
    }
  }, [isHome, location.hash]);

  const handleSectionLink = (hash: string) => {
    setMobileMenuOpen(false);
    if (!isHome) {
      navigate(`/${hash}`);
      return;
    }
    const el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail("");
  };

  const portalLink = user && (user.role === "admin" || user.role === "staff") ? "/admin" : "/portal";
  const portalLabel =
    user && (user.role === "admin" || user.role === "staff") ? t.nav.atelierStudio : t.nav.portal;

  const isFloatingHero = isHome && !scrolled;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3EDE4] text-[#252321]">
      {/* Transparent Floating Navigation Bar */}
      <header
        className={
          isHome
            ? "fixed top-3 sm:top-4 left-0 right-0 z-50 px-3 sm:px-6 lg:px-10 transition-all duration-500"
            : "sticky top-0 z-50 bg-[#F3EDE4]/95 backdrop-blur-md border-b border-[#3D302C]/12 transition-all duration-300"
        }
      >
        <div
          className={
            isHome
              ? `max-w-[1380px] mx-auto px-4 sm:px-7 h-16 lg:h-[72px] rounded-full flex items-center justify-between gap-3 transition-all duration-500 ${
                  isFloatingHero
                    ? "bg-[#252321]/35 backdrop-blur-xl border border-[#F3EDE4]/20 text-[#F3EDE4] shadow-[0_14px_44px_-12px_rgba(0,0,0,0.45)]"
                    : "bg-[#F3EDE4]/92 backdrop-blur-xl border border-[#3D302C]/15 text-[#252321] shadow-[0_14px_40px_-14px_rgba(37,35,33,0.22)]"
                }`
              : "max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-3 text-[#252321]"
          }
        >
          <Link to="/" className="flex flex-col leading-none group shrink-0">
            <span className="font-editorial text-lg sm:text-xl tracking-[0.3em] font-medium">
              {t.brand.wordmark}
            </span>
            <span
              className={`text-[8px] tracking-[0.26em] uppercase mt-1 hidden sm:block transition-colors ${
                isFloatingHero ? "text-[#C6A77B]" : "text-[#3D302C]/65"
              }`}
            >
              {t.brand.cities}
            </span>
          </Link>

          <nav
            aria-label={t.nav.ariaLabel}
            className={`hidden xl:flex items-center gap-4 2xl:gap-6 text-[12px] font-medium tracking-[0.14em] uppercase ${
              isFloatingHero ? "text-[#F3EDE4]/90" : "text-[#3D302C]/80"
            }`}
          >
            <Link
              to="/"
              onClick={() => isHome && window.scrollTo({ top: 0, behavior: "smooth" })}
              className="hover:text-[#C6A77B] transition-colors whitespace-nowrap"
            >
              {t.nav.home}
            </Link>
            <Link
              to="/services?experience=women"
              className="hover:text-[#C6A77B] transition-colors whitespace-nowrap"
            >
              {t.nav.women}
            </Link>
            <Link
              to="/men-services"
              className="hover:text-[#C6A77B] transition-colors whitespace-nowrap"
            >
              {t.nav.men}
            </Link>
            <Link to="/services" className="hover:text-[#C6A77B] transition-colors whitespace-nowrap">
              {t.nav.services}
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink("#experts")}
              className="hover:text-[#C6A77B] transition-colors uppercase cursor-pointer whitespace-nowrap"
            >
              {t.nav.ourStylists}
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("#gallery")}
              className="hover:text-[#C6A77B] transition-colors uppercase cursor-pointer whitespace-nowrap"
            >
              {t.nav.gallery}
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("#contact")}
              className="hover:text-[#C6A77B] transition-colors uppercase cursor-pointer whitespace-nowrap"
            >
              {t.nav.contact}
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-2.5">
              <Link
                to={portalLink}
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] uppercase transition-colors px-2 py-2 whitespace-nowrap ${
                  isFloatingHero
                    ? "text-[#F3EDE4]/85 hover:text-[#C6A77B]"
                    : "text-[#3D302C]/80 hover:text-[#C6A77B]"
                }`}
                title={portalLabel}
              >
                <UserIcon className="w-3.5 h-3.5 text-[#C6A77B]" />
                <span>{portalLabel}</span>
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={logout}
                  className={`text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors whitespace-nowrap ${
                    isFloatingHero
                      ? "text-[#F3EDE4]/65 hover:text-[#F3EDE4]"
                      : "text-[#3D302C]/60 hover:text-[#252321]"
                  }`}
                >
                  {t.nav.signOut}
                </button>
              )}
              <Link
                to="/book"
                className={`text-[11px] font-medium tracking-[0.14em] uppercase px-4 py-2.5 rounded-full transition-all duration-300 whitespace-nowrap ${
                  isFloatingHero
                    ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] shadow-md"
                    : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                }`}
              >
                {t.nav.bookAppointment}
              </Link>
            </div>

            {/* Top-Right Language Switcher (Kannada & English) */}
            <div
              role="group"
              aria-label="Language selector"
              className={`inline-flex items-center rounded-full p-0.5 border transition-colors ${
                isFloatingHero
                  ? "border-[#C6A77B]/45 bg-[#252321]/55"
                  : "border-[#3D302C]/20 bg-[#FAF7F2]"
              }`}
            >
              <button
                type="button"
                onClick={() => setLang("kn")}
                aria-pressed={lang === "kn"}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  lang === "kn"
                    ? isFloatingHero
                      ? "bg-[#C6A77B] text-[#252321] shadow-sm"
                      : "bg-[#252321] text-[#F3EDE4] shadow-sm"
                    : isFloatingHero
                    ? "text-[#F3EDE4]/85 hover:text-[#C6A77B]"
                    : "text-[#3D302C]/75 hover:text-[#252321]"
                }`}
              >
                Kannada
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  lang === "en"
                    ? isFloatingHero
                      ? "bg-[#C6A77B] text-[#252321] shadow-sm"
                      : "bg-[#252321] text-[#F3EDE4] shadow-sm"
                    : isFloatingHero
                    ? "text-[#F3EDE4]/85 hover:text-[#C6A77B]"
                    : "text-[#3D302C]/75 hover:text-[#252321]"
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              className="xl:hidden p-2 rounded-full transition-colors cursor-pointer"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={t.nav.toggleMenu}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden mt-2 max-w-[1380px] mx-auto rounded-3xl border border-[#C6A77B]/30 bg-[#252321]/96 backdrop-blur-xl text-[#F3EDE4] px-6 py-6 space-y-5 shadow-2xl">
            <div className="grid grid-cols-2 gap-3 text-xs font-medium tracking-[0.14em] uppercase">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#C6A77B]">
                {t.nav.home}
              </Link>
              <Link
                to="/services?experience=women"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-[#C6A77B]"
              >
                {t.nav.women}
              </Link>
              <Link
                to="/men-services"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-[#C6A77B]"
              >
                {t.nav.men}
              </Link>
              <Link to="/services" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#C6A77B]">
                {t.nav.services}
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink("#experts")}
                className="text-left py-2 uppercase hover:text-[#C6A77B]"
              >
                {t.nav.ourStylists}
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink("#gallery")}
                className="text-left py-2 uppercase hover:text-[#C6A77B]"
              >
                {t.nav.gallery}
              </button>
              <button
                type="button"
                onClick={() => handleSectionLink("#contact")}
                className="text-left py-2 uppercase hover:text-[#C6A77B]"
              >
                {t.nav.contact}
              </button>
              <Link to={portalLink} onClick={() => setMobileMenuOpen(false)} className="py-2 text-[#C6A77B]">
                {portalLabel}
              </Link>
            </div>
            <div className="pt-2 border-t border-[#F3EDE4]/10 flex flex-col sm:flex-row gap-3">
              <Link
                to="/book"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center bg-[#C6A77B] text-[#252321] text-xs font-semibold tracking-[0.15em] uppercase px-6 py-3.5 rounded-full"
              >
                {t.nav.bookAppointment}
              </Link>
              <Link
                to="/consultation"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center border border-[#F3EDE4]/25 text-[#F3EDE4] text-xs font-medium tracking-[0.14em] uppercase px-6 py-3.5 rounded-full"
              >
                {t.nav.consultationQuiz}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Floating "BOOK YOUR EXPERIENCE" CTA */}
      {location.pathname !== "/book" && (
        <Link
          to="/book"
          className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 group inline-flex items-center gap-3 bg-[#252321] hover:bg-[#3D302C] text-[#F3EDE4] border border-[#C6A77B]/60 hover:border-[#C6A77B] rounded-full pl-5 pr-4 py-3.5 shadow-[0_18px_45px_-10px_rgba(37,35,33,0.65)] transition-all duration-300 hover:-translate-y-0.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#C6A77B] transition-transform duration-300 group-hover:rotate-12" />
          <span className="text-[11px] font-medium uppercase tracking-[0.16em]">
            {t.nav.bookYourExperience}
          </span>
          <span className="w-7 h-7 rounded-full bg-[#C6A77B] text-[#252321] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <Calendar className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* Editorial Footer */}
      <footer className="bg-[#252321] text-[#F3EDE4] border-t border-[#3D302C]">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          <div className="space-y-4">
            <div>
              <p className="font-editorial text-xl tracking-[0.28em] text-[#F3EDE4]">
                {t.brand.wordmark}
              </p>
              <p className="text-[10px] tracking-[0.22em] uppercase text-[#C6A77B] mt-1.5">
                {t.brand.tagline}
              </p>
            </div>
            <p className="text-sm text-[#F3EDE4]/70 leading-relaxed">
              {t.footer.description}
            </p>
            <div className="flex gap-5 pt-2 text-xs uppercase tracking-[0.14em] text-[#C6A77B]">
              <a href={SALON_THEME.social.instagram} target="_blank" rel="noreferrer" className="hover:text-[#F3EDE4]">
                {t.footer.instagram}
              </a>
              <a href={SALON_THEME.social.pinterest} target="_blank" rel="noreferrer" className="hover:text-[#F3EDE4]">
                {t.footer.pinterest}
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.18em] text-[#C6A77B] font-medium mb-4">
              {t.footer.atelierExperiences}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F3EDE4]/75">
              <li>
                <Link to="/services?experience=women" className="hover:text-[#C6A77B] transition-colors">
                  {t.footer.womensSuite}
                </Link>
              </li>
              <li>
                <Link to="/men-services" className="hover:text-[#C6A77B] transition-colors">
                  {t.footer.mensAtelier}
                </Link>
              </li>
              <li><Link to="/services" className="hover:text-[#C6A77B] transition-colors">{t.footer.fullServiceMenu}</Link></li>
              <li><Link to="/consultation" className="hover:text-[#C6A77B] transition-colors">{t.footer.personalConsultationQuiz}</Link></li>
              <li><Link to="/book" className="hover:text-[#C6A77B] transition-colors">{t.footer.reserveAppointment}</Link></li>
              <li><Link to="/portal" className="hover:text-[#C6A77B] transition-colors">{t.footer.clientPortalLoyalty}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.18em] text-[#C6A77B] font-medium mb-4">
              {t.footer.maisonStandards}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F3EDE4]/70 leading-relaxed">
              <li>{t.footer.standard1}</li>
              <li>{t.footer.standard2}</li>
              <li>{t.footer.standard3}</li>
              <li>{t.footer.standard4}</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.18em] text-[#C6A77B] font-medium mb-4">
              {t.footer.maisonInvitations}
            </h4>
            <p className="text-sm text-[#F3EDE4]/70 mb-4">
              {t.footer.invitationsCopy}
            </p>
            {newsletterSubscribed ? (
              <p className="text-sm text-[#C6A77B] font-medium">
                {t.footer.invitationSuccess}
              </p>
            ) : (
              <form onSubmit={handleNewsletter} className="flex flex-col gap-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={t.footer.emailPlaceholder}
                  className="bg-[#3D302C]/55 border border-[#C6A77B]/25 rounded-full px-4 py-2.5 text-sm text-[#F3EDE4] placeholder:text-[#F3EDE4]/45 focus:outline-none focus:border-[#C6A77B]"
                />
                <button
                  type="submit"
                  className="bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.15em] py-2.5 px-5 rounded-full transition-colors cursor-pointer"
                >
                  {t.footer.joinPrivateList}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-[#3D302C] py-6 px-6 lg:px-10 text-center sm:flex sm:items-center sm:justify-between max-w-[1380px] mx-auto text-xs text-[#F3EDE4]/55">
          <span>© {new Date().getFullYear()} {t.brand.wordmark}. {t.brand.tagline}</span>
          <span className="block sm:inline mt-2 sm:mt-0">
            <Link to="/admin" className="hover:text-[#C6A77B] transition-colors">{t.nav.atelierStudio}</Link> · {t.footer.designedAroundYou}
          </span>
        </div>
      </footer>
    </div>
  );
}
