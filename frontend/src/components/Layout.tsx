import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Sparkles, User as UserIcon, X } from "lucide-react";
import { SALON_THEME } from "../config/theme";
import { useAuth } from "../context/AuthContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [offerIdx, setOfferIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOfferIdx((prev) => (prev + 1) % SALON_THEME.announcements.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleSectionLink = (hash: string) => {
    if (location.pathname !== "/") {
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
    user && (user.role === "admin" || user.role === "staff") ? "Atelier Studio" : "Client Portal";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      {/* 1. Dismissible / Rotating Announcement Bar */}
      {announcementVisible && (
        <div className="bg-[#1C1917] text-[#FAF8F5] text-xs tracking-wider py-2.5 px-4 relative z-50">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-center pr-8">
            <Sparkles className="w-3.5 h-3.5 text-[#9A7B56] shrink-0 hidden sm:inline" />
            <p className="font-medium tracking-[0.06em] uppercase text-[11px] sm:text-xs transition-opacity duration-500">
              {SALON_THEME.announcements[offerIdx]}
            </p>
          </div>
          <button
            onClick={() => setAnnouncementVisible(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#E6DFD5]/70 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Sticky Editorial Navigation */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/92 backdrop-blur-md border-b border-[#E6DFD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-editorial text-sm sm:text-base lg:text-lg tracking-[0.22em] font-medium text-[#1C1917] whitespace-nowrap"
          >
            {SALON_THEME.brandWordmark}
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-[13px] font-medium tracking-[0.08em] uppercase text-[#57534E]">
            <Link to="/" className="hover:text-[#1C1917] transition-colors">
              Home
            </Link>
            <Link to="/services" className="hover:text-[#1C1917] transition-colors">
              Services
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink("#about")}
              className="hover:text-[#1C1917] transition-colors uppercase cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("#gallery")}
              className="hover:text-[#1C1917] transition-colors uppercase cursor-pointer"
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("#contact")}
              className="hover:text-[#1C1917] transition-colors uppercase cursor-pointer"
            >
              Contact
            </button>
          </nav>

          <div className="hidden lg:flex items-center gap-4">
            <Link
              to={portalLink}
              className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.06em] uppercase text-[#1C1917] hover:text-[#9A7B56] transition-colors px-3 py-2"
            >
              <UserIcon className="w-4 h-4 text-[#9A7B56]" />
              {user ? `${portalLabel}` : "Client Portal"}
            </Link>
            {user && (
              <button
                type="button"
                onClick={logout}
                className="text-xs uppercase tracking-widest text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                Sign out
              </button>
            )}
            <Link
              to="/book"
              className="bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium tracking-[0.12em] uppercase px-6 py-3 rounded-full transition-colors duration-300"
            >
              Book Appointment
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden p-2 text-[#1C1917]"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E6DFD5] bg-[#FAF8F5] px-6 py-6 space-y-4">
            <div className="flex flex-col gap-3 text-sm font-medium tracking-[0.08em] uppercase">
              <Link to="/" className="py-1">Home</Link>
              <Link to="/services" className="py-1">Services</Link>
              <Link to="/consultation" className="py-1">Consultation Quiz</Link>
              <button type="button" onClick={() => handleSectionLink("#about")} className="text-left py-1 uppercase">
                About
              </button>
              <button type="button" onClick={() => handleSectionLink("#gallery")} className="text-left py-1 uppercase">
                Gallery
              </button>
              <button type="button" onClick={() => handleSectionLink("#contact")} className="text-left py-1 uppercase">
                Contact
              </button>
              <Link to={portalLink} className="py-1 text-[#9A7B56]">
                {portalLabel}
              </Link>
            </div>
            <Link
              to="/book"
              className="block text-center bg-[#1C1917] text-[#FAF8F5] text-xs font-medium tracking-[0.12em] uppercase px-6 py-3.5 rounded-full"
            >
              Book Appointment
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* 11. Editorial Footer */}
      <footer className="bg-[#1C1917] text-[#E6DFD5] border-t border-[#2E2925]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          <div className="space-y-4">
            <p className="font-editorial text-base tracking-[0.2em] text-[#FAF8F5]">
              {SALON_THEME.brandWordmark}
            </p>
            <p className="text-sm text-[#E6DFD5]/75 leading-relaxed">
              {SALON_THEME.tagline}
            </p>
            <div className="flex gap-4 pt-2 text-xs uppercase tracking-[0.14em] text-[#9A7B56]">
              <a href={SALON_THEME.social.instagram} target="_blank" rel="noreferrer" className="hover:text-white">
                Instagram
              </a>
              <a href={SALON_THEME.social.pinterest} target="_blank" rel="noreferrer" className="hover:text-white">
                Pinterest
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.16em] text-[#9A7B56] font-medium mb-4">
              Atelier Links
            </h4>
            <ul className="space-y-2.5 text-sm text-[#E6DFD5]/80">
              <li><Link to="/services" className="hover:text-white transition-colors">Service Menu</Link></li>
              <li><Link to="/consultation" className="hover:text-white transition-colors">Beauty Consultation Quiz</Link></li>
              <li><Link to="/book" className="hover:text-white transition-colors">Online Booking</Link></li>
              <li><Link to="/portal" className="hover:text-white transition-colors">Client Portal & Loyalty</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Staff & Admin Studio</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.16em] text-[#9A7B56] font-medium mb-4">
              Salon Policies
            </h4>
            <ul className="space-y-2.5 text-sm text-[#E6DFD5]/75 leading-relaxed">
              <li>12-hour notice required for complimentary rescheduling or cancellation.</li>
              <li>All instruments undergo hospital-grade autoclave sterilization.</li>
              <li>Before & after imagery is shared exclusively with explicit client consent.</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.16em] text-[#9A7B56] font-medium mb-4">
              Private Notes & Seasonal Offers
            </h4>
            <p className="text-sm text-[#E6DFD5]/75 mb-4">
              Receive seasonal treatment invitations and atelier privileges.
            </p>
            {newsletterSubscribed ? (
              <p className="text-sm text-[#9A7B56] font-medium">
                Welcome to the Atelier list. Your seasonal invitation is on its way.
              </p>
            ) : (
              <form onSubmit={handleNewsletter} className="flex flex-col gap-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Your email address"
                  className="bg-[#292421] border border-[#3E3833] rounded-full px-4 py-2.5 text-sm text-[#FAF8F5] placeholder:text-[#E6DFD5]/45 focus:outline-none focus:border-[#9A7B56]"
                />
                <button
                  type="submit"
                  className="bg-[#9A7B56] hover:bg-[#B29169] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] py-2.5 px-5 rounded-full transition-colors cursor-pointer"
                >
                  Join Private List
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-[#2E2925] py-6 px-6 lg:px-10 text-center sm:flex sm:items-center sm:justify-between max-w-7xl mx-auto text-xs text-[#E6DFD5]/55">
          <span>© {new Date().getFullYear()} {SALON_THEME.brandWordmark}. White-Label Luxury Edition.</span>
          <span className="block sm:inline mt-2 sm:mt-0">Designed around you.</span>
        </div>
      </footer>
    </div>
  );
}
