/**
 * White-Label Salon Configuration & Brand Tokens (@salon/theme)
 * Customize this single file to rebrand both Web and Native Mobile apps per salon client.
 */
export interface WhiteLabelConfig {
  brandWordmark: string;
  shortTitle: string;
  logoMonogram: string;
  tagline: string;
  heroHeadline: string;
  heroSubcopy: string;
  currencySymbol: string;
  locale: string;
  palette: {
    background: string;
    surface: string;
    surfaceElevated: string;
    ink: string;
    inkMuted: string;
    taupe: string;
    bronze: string;
    bronzeDark: string;
    success: string;
    danger: string;
  };
  typography: {
    webSerif: string;
    webSans: string;
    mobileSerifRegular: string;
    mobileSerifMedium: string;
    mobileSansRegular: string;
    mobileSansMedium: string;
  };
  announcements: string[];
  contact: {
    addressLine1: string;
    addressLine2: string;
    phone: string;
    whatsapp: string;
    email: string;
    hours: { days: string; time: string }[];
    coordinatesLabel: string;
  };
  social: {
    instagram: string;
    pinterest: string;
  };
  whyChooseUs: {
    eyebrow: string;
    title: string;
    description: string;
  }[];
  offers: {
    tag: string;
    title: string;
    subtitle: string;
    code?: string;
    ctaLabel: string;
    ctaPath: string;
  }[];
}

export const SALON_THEME: WhiteLabelConfig = {
  brandWordmark: "BEAUTY · SKIN · HAIR · YOU",
  shortTitle: "Atelier Maison",
  logoMonogram: "B·S·H·Y",
  tagline:
    "Beauty that feels like you. A little luxury. A lot of confidence. An experience designed around you.",
  heroHeadline: "Beauty that feels like you.",
  heroSubcopy:
    "A little luxury. A lot of confidence. An experience designed around you—crafted with restorative botanicals, clinical precision, and unhurried artistry.",
  currencySymbol: "₹",
  locale: "en-IN",
  palette: {
    background: "#FAF8F5",
    surface: "#F3EFE8",
    surfaceElevated: "#FFFFFF",
    ink: "#1C1917",
    inkMuted: "#57534E",
    taupe: "#E6DFD5",
    bronze: "#9A7B56",
    bronzeDark: "#7E6242",
    success: "#2E6F40",
    danger: "#B91C1C",
  },
  typography: {
    webSerif: '"Playfair Display", Georgia, serif',
    webSans: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    mobileSerifRegular: "PlayfairDisplay_400Regular",
    mobileSerifMedium: "PlayfairDisplay_500Medium",
    mobileSansRegular: "DMSans_400Regular",
    mobileSansMedium: "DMSans_500Medium",
  },
  announcements: [
    "Winter Luminance Ritual · Complimentary Botanical Scalp Spa with any Signature Hair Styling",
    "Digital Atelier Gift Vouchers · Share unhurried luxury starting at ₹500",
    "New Client Privilege · Complete your Beauty Consultation Quiz for a tailored ritual plan",
  ],
  contact: {
    addressLine1: "42 Atelier Row, 100 Feet Road, Indiranagar",
    addressLine2: "Bengaluru, Karnataka 560038",
    phone: "+91 80 4128 9200",
    whatsapp: "+91 98201 44120",
    email: "concierge@atelierbeauty.in",
    hours: [
      { days: "Monday – Saturday", time: "10:00 AM – 8:00 PM" },
      { days: "Sunday", time: "Closed for Atelier Reset" },
    ],
    coordinatesLabel: "12.9716° N, 77.6412° E · Valet Parking Available",
  },
  social: {
    instagram: "https://instagram.com",
    pinterest: "https://pinterest.com",
  },
  whyChooseUs: [
    {
      eyebrow: "01 · Experience",
      title: "Unhurried Private Suites",
      description:
        "Thoughtfully paced appointments in serene alabaster suites with herbal infusions and zero assembly-line rush.",
    },
    {
      eyebrow: "02 · Curated Products",
      title: "Clean Botanical Formulations",
      description:
        "Small-batch, ammonia-free glosses and barrier-respecting actives sourced from Milan, Kyoto, and Paris.",
    },
    {
      eyebrow: "03 · Clinical Hygiene",
      title: "Hospital-Grade Sterilization",
      description:
        "Autoclave-sterilized implements, single-use organic linens, and HEPA-purified treatment suites.",
    },
    {
      eyebrow: "04 · Master Expertise",
      title: "Architectural Artistry",
      description:
        "Senior directors trained in bone-structure tailoring, skin diagnostics, and soft-editorial color theory.",
    },
  ],
  offers: [
    {
      tag: "Seasonal Privilege",
      title: "The Luminance Duo",
      subtitle:
        "Pair Signature Hair Styling with our Signature Facial in one afternoon and earn double Atelier Loyalty points.",
      ctaLabel: "Reserve the Duo",
      ctaPath: "/book",
    },
    {
      tag: "Atelier Gift Cards",
      title: "Gift Unhurried Confidence",
      subtitle:
        "Instant digital gift vouchers delivered by email with a 12-month validity across every hair, skin, and nail ritual.",
      code: "Try GFT-LUXE-2026",
      ctaLabel: "Purchase Gift Card",
      ctaPath: "/portal?tab=gifts",
    },
  ],
};

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (Number.isNaN(num)) return `${SALON_THEME.currencySymbol}0`;
  return `${SALON_THEME.currencySymbol}${num.toLocaleString(SALON_THEME.locale, {
    maximumFractionDigits: 0,
  })}`;
}
