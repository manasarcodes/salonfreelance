export type Language = "en" | "kn";

export interface TranslationDictionary {
  meta: {
    title: string;
  };
  brand: {
    wordmark: string;
    tagline: string;
    cities: string;
    maisonLumiere: string;
  };
  nav: {
    ariaLabel: string;
    home: string;
    women: string;
    men: string;
    services: string;
    ourStylists: string;
    gallery: string;
    contact: string;
    portal: string;
    clientPortal: string;
    atelierStudio: string;
    signOut: string;
    bookAppointment: string;
    consultationQuiz: string;
    toggleMenu: string;
    bookYourExperience: string;
    admin: string;
    adminPortal: string;
  };
  language: {
    select: string;
    english: string;
    kannada: string;
  };
  footer: {
    description: string;
    instagram: string;
    pinterest: string;
    atelierExperiences: string;
    womensSuite: string;
    mensAtelier: string;
    fullServiceMenu: string;
    personalConsultationQuiz: string;
    reserveAppointment: string;
    clientPortalLoyalty: string;
    maisonStandards: string;
    standard1: string;
    standard2: string;
    standard3: string;
    standard4: string;
    maisonInvitations: string;
    invitationsCopy: string;
    invitationSuccess: string;
    emailPlaceholder: string;
    joinPrivateList: string;
    designedAroundYou: string;
  };
  home: {
    heroAriaLabel: string;
    womenAlt: string;
    womenEyebrow: string;
    womenHeading1: string;
    womenHeading2: string;
    womenSubcopy: string;
    exploreWomensServices: string;
    menAlt: string;
    menEyebrow: string;
    menHeading1: string;
    menHeading2: string;
    menSubcopy: string;
    exploreMensServices: string;
    philosophyEyebrow: string;
    philosophyHeading1: string;
    philosophyHeading2: string;
    philosophyBody: string;
    sanctuaryAlt: string;
    bespokeDiagnostics: string;
    tailoredTo: string;
    quizAriaLabel: string;
    womenSectionEyebrow: string;
    womenSectionTitle: string;
    womenSectionSubtitle: string;
    viewCompleteWomensMenu: string;
    menSectionEyebrow: string;
    menSectionTitle: string;
    menSectionSubtitle: string;
    exploreAll20MensServices: string;
    fromPrefix: string;
    minSuffix: string;
    book: string;
    galleryEyebrow: string;
    galleryTitle: string;
    galleryDisplayLabel: string;
    photoGallery: string;
    videoGallery: string;
    photoGalleryCategories: string;
    clientConsentVerified: string;
    viewAfter: string;
    compareBefore: string;
    ritualSuffix: string;
    before: string;
    after: string;
    expertsEyebrow: string;
    expertsTitle: string;
    expertsSubtitle: string;
    bookWithPrefix: string;
    bookWithSuffix: string;
    testimonialsEyebrow: string;
    testimonialsTitle: string;
    verifiedReviewsBadge: string;
    verifiedVisit: string;
    privilegesEyebrow: string;
    privilegesTitle: string;
    priveMembership: string;
    earnPointsTitle: string;
    priveDescription: string;
    joinPrive: string;
    finalHeadline1: string;
    finalHeadline2: string;
    finalHeadline3: string;
    finalSubtitle: string;
    bookAppointmentNow: string;
    takeConsultationQuiz: string;
    visitMaison: string;
    locationTitle: string;
    whatsappConcierge: string;
    flagshipMap: string;
    openDirections: string;
    reserveYourSuite: string;
    whyChooseUs: { eyebrow: string; title: string; description: string }[];
    offers: { tag: string; title: string; subtitle: string; code?: string; ctaLabel: string }[];
    contact: {
      addressLine1: string;
      addressLine2: string;
      coordinatesLabel: string;
      hours: { days: string; time: string }[];
    };
  };
  common: {
    loading: string;
    backToServices: string;
    details: string;
    bookNow: string;
    selectService: string;
    searchTreatments: string;
    searchMensPlaceholder: string;
    noTreatmentsMatch: string;
    clearSearchHint: string;
    noMensMatch: string;
    clearMensHint: string;
    all: string;
    previous: string;
    continue: string;
    cancel: string;
    save: string;
    submit: string;
    close: string;
    signIn: string;
    createAccount: string;
    email: string;
    password: string;
    phone: string;
    fullName: string;
  };
  servicesPage: {
    eyebrow: string;
    titleMen: string;
    titleWomen: string;
    titleAll: string;
    subtitle: string;
    expWomen: string;
    expMen: string;
    expAll: string;
  };
  menServicesPage: {
    eyebrow: string;
    title1: string;
    title2: string;
    subtitle: string;
    startBooking: string;
    exploreWomen: string;
    imageAlt: string;
    tailoredMenu: string;
    curatedRitualsSuffix: string;
  };
  serviceDetail: {
    notFound: string;
    notActive: string;
    ritualSuffix: string;
    dedicatedPrefix: string;
    dedicatedSuffix: string;
    sterilizationFeature: string;
    pricingFeature: string;
    assignedSpecialists: string;
    personalizeViaQuiz: string;
  };
  quizPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stepOf: string;
    completeSuffix: string;
    step1Title: string;
    step1Sub: string;
    step2Title: string;
    step2Sub: string;
    step3Title: string;
    preferredCategories: string;
    step4Title: string;
    step4Sub: string;
    notesLabel: string;
    notesPlaceholder: string;
    savedTitle: string;
    savedSubAuth: string;
    savedSubGuest: string;
    hairLabel: string;
    skinLabel: string;
    desiredLookLabel: string;
    notSpecified: string;
    tailored: string;
    recommendedTitle: string;
    proceedToBooking: string;
    retakeQuiz: string;
    personalizing: string;
    saveAndView: string;
  };
  bookingPage: {
    title: string;
    subtitle: string;
    steps: string[];
    chooseExperience: string;
    womensExperience: string;
    mensExperience: string;
    allServices: string;
    selectServicesTitle: string;
    selectServicesSub: string;
    selectStylistTitle: string;
    anyAvailableStylist: string;
    anyAvailableDesc: string;
    selectDateTitle: string;
    selectDateSub: string;
    sundayClosed: string;
    selectTimeTitle: string;
    noSlotsAvailable: string;
    yourDetailsTitle: string;
    consultationNotesLabel: string;
    consultationNotesPlaceholder: string;
    attachQuizLabel: string;
    reminderConsentLabel: string;
    marketingConsentLabel: string;
    reviewTitle: string;
    giftCardLabel: string;
    giftCardPlaceholder: string;
    apply: string;
    payNowLabel: string;
    confirmBooking: string;
    confirming: string;
    confirmedTitle: string;
    bookingRefLabel: string;
    addToCalendar: string;
    bookAnother: string;
    viewPortal: string;
    selectedSummary: string;
    totalDuration: string;
    totalAmount: string;
    back: string;
    next: string;
  };
  portalPage: {
    loadingPortal: string;
    privateAccess: string;
    clientPortalTitle: string;
    createProfileTitle: string;
    authSubtitle: string;
    newGuestLink: string;
    alreadyRegisteredLink: string;
    quickDemoClient: string;
    fillDemoClient: string;
    staffOrAdmin: string;
    signInAtStudio: string;
    marketingOptIn: string;
    welcomeBack: string;
    clientSanctuary: string;
    tabs: {
      appointments: string;
      quiz: string;
      loyalty: string;
      gifts: string;
    };
    openAdminStudio: string;
    forHerSuite: string;
    exploreBookWomen: string;
    forHimAtelier: string;
    exploreBookMen: string;
    bookArrow: string;
    exploreArrow: string;
    upcomingReservations: string;
    newBooking: string;
    noUpcoming: string;
    withStylist: string;
    reschedule: string;
    visitHistory: string;
    noPast: string;
    leaveReview: string;
    consultationProfileTitle: string;
    consultationProfileSub: string;
    updateQuiz: string;
    hairType: string;
    skinType: string;
    desiredLook: string;
    concerns: string;
    noneNoted: string;
    allergiesPrefs: string;
    noQuizYet: string;
    privilegeTier: string;
    availableBalance: string;
    pointsSuffix: string;
    redeemReward: string;
    pointsActivity: string;
    sendGiftCard: string;
    recipientEmail: string;
    valueLabel: string;
    issueGiftVoucher: string;
    checkVoucherBalance: string;
    check: string;
    yourDigitalVouchers: string;
    noVouchers: string;
    atelierGiftCard: string;
    remainingBalance: string;
    forLabel: string;
    expLabel: string;
    rescheduleModalTitle: string;
    confirmReschedule: string;
    reviewModalTitle: string;
    ratingLabel: string;
    commentLabel: string;
    consentGalleryLabel: string;
    submitReview: string;
  };
  adminPage: {
    studioLabel: string;
    signInTitle: string;
    signInSub: string;
    quickDemoLogins: string;
    dashboardTitle: string;
    manualApprovalOn: string;
    instantConfirmOn: string;
    tabs: {
      appointments: string;
      services: string;
      staff: string;
      crm: string;
      reviews: string;
    };
    totalBookings: string;
    confirmedRevenue: string;
    activeClients: string;
    avgRating: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    meta: {
      title: "LUMIÈRE — THE ART OF LOOKING EXCEPTIONAL.",
    },
    brand: {
      wordmark: "LUMIÈRE",
      tagline: "THE ART OF LOOKING EXCEPTIONAL.",
      cities: "Paris · Bengaluru",
      maisonLumiere: "Maison Lumière",
    },
    nav: {
      ariaLabel: "Primary Navigation",
      home: "Home",
      women: "Women",
      men: "Men",
      services: "Services",
      ourStylists: "Our Stylists",
      gallery: "Gallery",
      contact: "Contact",
      portal: "Portal",
      clientPortal: "Client Portal",
      atelierStudio: "Atelier Studio",
      signOut: "Sign out",
      bookAppointment: "Book Appointment",
      consultationQuiz: "Consultation Quiz",
      toggleMenu: "Toggle navigation menu",
      bookYourExperience: "Book Your Experience",
      admin: "Admin",
      adminPortal: "Admin Portal",
    },
    language: {
      select: "Choose language",
      english: "English",
      kannada: "Kannada",
    },
    footer: {
      description:
        "An international unisex luxury salon uniting women's couture hair & skin rituals with precision men's grooming.",
      instagram: "Instagram",
      pinterest: "Pinterest",
      atelierExperiences: "Atelier Experiences",
      womensSuite: "Women's Signature Suite",
      mensAtelier: "Men's Grooming Atelier",
      fullServiceMenu: "Full Service Menu",
      personalConsultationQuiz: "Personal Consultation Quiz",
      reserveAppointment: "Reserve Appointment",
      clientPortalLoyalty: "Client Portal & Loyalty",
      maisonStandards: "Maison Standards",
      standard1: "Private women's & men's acoustic suites with bespoke refreshment service.",
      standard2: "Hospital-grade autoclave sterilization across every instrument.",
      standard3: "12-hour notice for complimentary rescheduling or cancellation.",
      standard4: "Client consent verified prior to publishing any transformation imagery.",
      maisonInvitations: "Maison Invitations",
      invitationsCopy: "Receive seasonal ritual previews and private loyalty privileges.",
      invitationSuccess: "Welcome to Maison Lumière. Your private invitation is on its way.",
      emailPlaceholder: "Your email address",
      joinPrivateList: "Join Private List",
      designedAroundYou: "Designed Around You",
    },
    home: {
      heroAriaLabel: "LUMIÈRE Women's and Men's Salon Experiences",
      womenAlt: "LUMIÈRE Women's Editorial Hair & Beauty Portrait",
      womenEyebrow: "Women's Sanctuary",
      womenHeading1: "Your Beauty.",
      womenHeading2: "Your Signature.",
      womenSubcopy: "Discover a world of beauty, elegance and transformation.",
      exploreWomensServices: "Explore Women's Services",
      menAlt: "LUMIÈRE Men's Precision Haircut & Grooming Portrait",
      menEyebrow: "Men's Atelier",
      menHeading1: "Redefine",
      menHeading2: "Your Style.",
      menSubcopy: "Precision cuts. Exceptional grooming. Unmistakable confidence.",
      exploreMensServices: "Explore Men's Services",
      philosophyEyebrow: "Our Philosophy",
      philosophyHeading1: "More Than a Salon.",
      philosophyHeading2: "A Personal Expression.",
      philosophyBody:
        "LUMIÈRE was conceived as a calm architectural sanctuary where women's couture hair & dermal rituals and men's bespoke grooming coexist with equal reverence.",
      sanctuaryAlt: "Maison Lumière private sanctuary",
      bespokeDiagnostics: "Bespoke Diagnostics",
      tailoredTo: "Tailored to your hair, skin & lifestyle",
      quizAriaLabel: "Take personal consultation quiz",
      womenSectionEyebrow: "For Her · Haircuts, Colouring, Styling, Facials & Spa",
      womenSectionTitle: "Women's Signature Services",
      womenSectionSubtitle:
        "Luminous dimensionality, silk-soft texture, and restorative dermal care delivered in warm, sun-lit suites.",
      viewCompleteWomensMenu: "View Complete Women's Menu",
      menSectionEyebrow: "For Him · Precision Cuts, Beard Styling, Facials & Scalp Rituals",
      menSectionTitle: "Men's Signature Services",
      menSectionSubtitle:
        "Architectural tailoring, hot-towel straight-razor grooming, and clinical skin recovery inside private espresso-toned suites.",
      exploreAll20MensServices: "Explore All 20 Men's Services",
      fromPrefix: "From ",
      minSuffix: "min",
      book: "Book",
      galleryEyebrow: "Real Client Results",
      galleryTitle: "Featured Transformations",
      galleryDisplayLabel: "Gallery display",
      photoGallery: "Photo Gallery",
      videoGallery: "Video Gallery",
      photoGalleryCategories: "Photo gallery categories",
      clientConsentVerified: "Client Consent Verified",
      viewAfter: "View After",
      compareBefore: "Compare Before",
      ritualSuffix: "Ritual",
      before: "Before",
      after: "After",
      expertsEyebrow: "Women's & Men's Master Directors",
      expertsTitle: "Meet Our Experts",
      expertsSubtitle:
        "Reserve directly with our senior female and male stylists, colourists, and dermal therapists.",
      bookWithPrefix: "Book with ",
      bookWithSuffix: "",
      testimonialsEyebrow: "Verified Guest Reflections",
      testimonialsTitle: "Words from Our Guests",
      verifiedReviewsBadge: "100% Verified Appointment Reviews",
      verifiedVisit: "Verified Visit",
      privilegesEyebrow: "Privileges & Membership",
      privilegesTitle: "Exclusive Offers & LUMIÈRE Privé",
      priveMembership: "LUMIÈRE Privé Membership",
      earnPointsTitle: "Earn Points on Every Visit",
      priveDescription:
        "Complimentary membership across Women's & Men's suites. Earn 10 loyalty points per ₹100, priority weekend slots, and seasonal birthday rituals.",
      joinPrive: "Join LUMIÈRE Privé",
      finalHeadline1: "Step Into Your Most",
      finalHeadline2: "Exceptional",
      finalHeadline3: "Self.",
      finalSubtitle:
        "Reserve a private women's styling & skin sanctuary or a tailored men's grooming session—crafted around your schedule.",
      bookAppointmentNow: "Book Appointment Now",
      takeConsultationQuiz: "Take Consultation Quiz",
      visitMaison: "Visit Maison Lumière",
      locationTitle: "Location & Concierge Hours",
      whatsappConcierge: "WhatsApp Concierge:",
      flagshipMap: "Indiranagar Flagship Map",
      openDirections: "Open Directions in Google Maps",
      reserveYourSuite: "Reserve Your Suite",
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
        },
        {
          tag: "Atelier Gift Cards",
          title: "Gift Unhurried Confidence",
          subtitle:
            "Instant digital gift vouchers delivered by email with a 12-month validity across every hair, skin, and nail ritual.",
          code: "Try GFT-LUXE-2026",
          ctaLabel: "Purchase Gift Card",
        },
      ],
      contact: {
        addressLine1: "42 Maison Lumière, 100 Feet Road, Indiranagar",
        addressLine2: "Bengaluru, Karnataka 560038",
        coordinatesLabel: "12.9716° N, 77.6412° E · Valet Parking Available",
        hours: [
          { days: "Monday – Saturday", time: "10:00 AM – 8:00 PM" },
          { days: "Sunday", time: "Closed for Atelier Reset" },
        ],
      },
    },
    common: {
      loading: "Loading...",
      backToServices: "Back to Services",
      details: "Details",
      bookNow: "Book Now",
      selectService: "Select Service",
      searchTreatments: "Search treatments...",
      searchMensPlaceholder: "Search haircuts, beard, facials...",
      noTreatmentsMatch: "No treatments match your filter",
      clearSearchHint: "Try clearing your search or selecting All.",
      noMensMatch: "No men's treatments match your filter",
      clearMensHint: "Clear your search or select All categories.",
      all: "All",
      previous: "Previous",
      continue: "Continue",
      cancel: "Cancel",
      save: "Save",
      submit: "Submit",
      close: "Close",
      signIn: "Sign In",
      createAccount: "Create Account",
      email: "Email",
      password: "Password",
      phone: "Phone Number",
      fullName: "Full Name",
    },
    servicesPage: {
      eyebrow: "LUMIÈRE Treatment Directory",
      titleMen: "Men's Grooming & Rituals",
      titleWomen: "Women's Services & Rituals",
      titleAll: "All Salon Services",
      subtitle: "Every session includes a bespoke diagnostic consultation and tailored aftercare guidance.",
      expWomen: "Women's Experience",
      expMen: "Men's Experience",
      expAll: "All Services",
    },
    menServicesPage: {
      eyebrow: "LUMIÈRE · Men's Grooming Atelier",
      title1: "Precision Cuts.",
      title2: "Exceptional Grooming.",
      subtitle:
        "Explore our complete menu of architectural haircuts, straight-razor beard sculpting, clinical skin treatments, and executive packages inside private espresso-toned suites.",
      startBooking: "Start Men's Booking",
      exploreWomen: "Explore Women's Services",
      imageAlt: "LUMIÈRE Men's Grooming",
      tailoredMenu: "Tailored Men's Menu",
      curatedRitualsSuffix: "Curated Grooming Rituals",
    },
    serviceDetail: {
      notFound: "Treatment Not Found",
      notActive: "This service may no longer be active.",
      ritualSuffix: "Ritual",
      dedicatedPrefix: "Dedicated",
      dedicatedSuffix: "-minute private suite session",
      sterilizationFeature: "Hospital-grade sterilization & clean botanical formulations",
      pricingFeature: "Server-verified pricing with zero hidden studio fees",
      assignedSpecialists: "Assigned Specialists",
      personalizeViaQuiz: "Personalize via Quiz",
    },
    quizPage: {
      eyebrow: "Bespoke Diagnostic",
      title: "Beauty Consultation Quiz",
      subtitle:
        "Share your hair texture, skin sensibility, and aesthetic goals. Your stylist reviews these notes prior to your arrival.",
      stepOf: "Step {step} of 4",
      completeSuffix: "% Complete",
      step1Title: "How would you describe your hair?",
      step1Sub: "Select the texture closest to your natural hair.",
      step2Title: "What is your skin profile?",
      step2Sub: "Helps our aestheticians calibrate botanical actives.",
      step3Title: "Desired Aesthetic & Focus",
      preferredCategories: "Preferred Ritual Categories",
      step4Title: "Key Concerns & Stylist Notes",
      step4Sub: "Select any sensitivities, priorities, or upcoming occasions.",
      notesLabel: "Allergies, Fragrance Preferences, or Inspiration Notes",
      notesPlaceholder:
        "E.g. Sensitive to strong citrus essential oils; preparing for an evening reception...",
      savedTitle: "Your Consultation Profile is Saved",
      savedSubAuth: "Saved directly to your Client Portal profile for all upcoming visits.",
      savedSubGuest: "Saved in your session—attach it seamlessly during Step 5 of booking.",
      hairLabel: "Hair",
      skinLabel: "Skin",
      desiredLookLabel: "Desired Look",
      notSpecified: "Not specified",
      tailored: "Tailored",
      recommendedTitle: "Recommended Rituals for You",
      proceedToBooking: "Proceed to Booking",
      retakeQuiz: "Retake Quiz",
      personalizing: "Personalizing...",
      saveAndView: "Save & View Recommendations",
    },
    bookingPage: {
      title: "Reserve Your Session",
      subtitle: "Select your suite, specialist, date, and preferred time.",
      steps: ["Services", "Stylist", "Date", "Time Slot", "Details", "Review", "Confirmed"],
      chooseExperience: "Choose Atelier Experience",
      womensExperience: "Women's Sanctuary",
      mensExperience: "Men's Atelier",
      allServices: "All Services",
      selectServicesTitle: "Select Your Treatments",
      selectServicesSub: "Choose one or more rituals for your session.",
      selectStylistTitle: "Choose Your Specialist",
      anyAvailableStylist: "Any Available Specialist",
      anyAvailableDesc: "Automatically match with our next available master stylist.",
      selectDateTitle: "Select Date",
      selectDateSub: "Choose an available date (Closed Sundays).",
      sundayClosed: "Closed",
      selectTimeTitle: "Choose Time Slot",
      noSlotsAvailable: "No open time slots on this date. Please try another day.",
      yourDetailsTitle: "Guest Details",
      consultationNotesLabel: "Consultation Notes (Optional)",
      consultationNotesPlaceholder: "Share hair/skin preferences, special occasions, or requests...",
      attachQuizLabel: "Attach saved Consultation Quiz profile",
      reminderConsentLabel: "Send booking confirmation & appointment reminder",
      marketingConsentLabel: "Receive seasonal LUMIÈRE invitations",
      reviewTitle: "Review Reservation",
      giftCardLabel: "Gift Card Code (Optional)",
      giftCardPlaceholder: "Enter code (e.g. GFT-LUXE-2026)",
      apply: "Apply",
      payNowLabel: "Complete payment online now (or pay at salon)",
      confirmBooking: "Confirm Reservation",
      confirming: "Confirming...",
      confirmedTitle: "Reservation Confirmed",
      bookingRefLabel: "Booking Reference",
      addToCalendar: "Download Calendar (.ics)",
      bookAnother: "Book Another Visit",
      viewPortal: "View in Client Portal",
      selectedSummary: "Reservation Summary",
      totalDuration: "Total Duration",
      totalAmount: "Total Amount",
      back: "Back",
      next: "Next Step",
    },
    portalPage: {
      loadingPortal: "Loading portal...",
      privateAccess: "LUMIÈRE Private Access",
      clientPortalTitle: "LUMIÈRE Client Portal",
      createProfileTitle: "Create LUMIÈRE Profile",
      authSubtitle:
        "Manage Women's & Men's appointments, LUMIÈRE Privé rewards, consultation notes, and gift vouchers.",
      newGuestLink: "New guest? Create your Client Portal account",
      alreadyRegisteredLink: "Already registered? Sign in",
      quickDemoClient: "Quick Demo Client",
      fillDemoClient: "Fill Demo Client (9820144120)",
      staffOrAdmin: "Staff or Admin?",
      signInAtStudio: "Sign in at Atelier Studio",
      marketingOptIn: "Receive seasonal invitations & loyalty updates",
      welcomeBack: "LUMIÈRE Privé · Welcome Back,",
      clientSanctuary: "Client Sanctuary",
      tabs: {
        appointments: "Appointments",
        quiz: "Style & Skin Profile",
        loyalty: "LUMIÈRE Privé",
        gifts: "Gift Cards",
      },
      openAdminStudio: "Open Admin Studio",
      forHerSuite: "For Her · Ivory Suite",
      exploreBookWomen: "Explore & Book Women's Services",
      forHimAtelier: "For Him · Espresso Atelier",
      exploreBookMen: "Explore & Book Men's Services",
      bookArrow: "Book →",
      exploreArrow: "Explore →",
      upcomingReservations: "Upcoming Reservations",
      newBooking: "+ New Booking",
      noUpcoming: "No upcoming appointments scheduled.",
      withStylist: "with",
      reschedule: "Reschedule",
      visitHistory: "Visit History",
      noPast: "No past appointments yet.",
      leaveReview: "Leave Review",
      consultationProfileTitle: "Beauty Consultation Profile",
      consultationProfileSub: "Shared privately with your stylist prior to every appointment.",
      updateQuiz: "Update Consultation Quiz",
      hairType: "Hair Type",
      skinType: "Skin Type",
      desiredLook: "Desired Look",
      concerns: "Concerns",
      noneNoted: "None noted",
      allergiesPrefs: "Allergies & Preferences",
      noQuizYet: "You haven’t completed your consultation quiz yet. Take 60 seconds to personalize your next visit.",
      privilegeTier: "Atelier Privilege Tier",
      availableBalance: "Available Balance",
      pointsSuffix: "pts",
      redeemReward: "Redeem Reward",
      pointsActivity: "Points Activity",
      sendGiftCard: "Send a Digital Gift Card",
      recipientEmail: "Recipient Email",
      valueLabel: "Value",
      issueGiftVoucher: "Issue Gift Voucher",
      checkVoucherBalance: "Check Voucher Balance",
      check: "Check",
      yourDigitalVouchers: "Your Digital Vouchers",
      noVouchers: "No gift vouchers purchased or received yet.",
      atelierGiftCard: "Atelier Gift Card",
      remainingBalance: "Remaining Balance",
      forLabel: "For:",
      expLabel: "Exp:",
      rescheduleModalTitle: "Reschedule Appointment",
      confirmReschedule: "Confirm Reschedule",
      reviewModalTitle: "Share Your Experience",
      ratingLabel: "Rating",
      commentLabel: "Your Reflection",
      consentGalleryLabel: "Allow LUMIÈRE to feature my review in the Transformation Gallery",
      submitReview: "Submit Review",
    },
    adminPage: {
      studioLabel: "LUMIÈRE Atelier Studio",
      signInTitle: "Staff & Admin Portal",
      signInSub: "Manage bookings, catalog services, stylist rosters, client CRM, and reviews.",
      quickDemoLogins: "Quick Demo Credentials",
      dashboardTitle: "Atelier Operations Studio",
      manualApprovalOn: "Manual Approval: ON",
      instantConfirmOn: "Instant Confirmation: ON",
      tabs: {
        appointments: "Appointments",
        services: "Services",
        staff: "Stylists",
        crm: "Client CRM",
        reviews: "Reviews",
      },
      totalBookings: "Total Bookings",
      confirmedRevenue: "Confirmed Revenue",
      activeClients: "Active Clients",
      avgRating: "Average Rating",
    },
  },

  kn: {
    meta: {
      title: "ಲುಮಿಯೆರ್ — ಅತ್ಯುತ್ತಮವಾಗಿ ಕಾಣುವ ಕಲೆ.",
    },
    brand: {
      wordmark: "ಲುಮಿಯೆರ್",
      tagline: "ಅತ್ಯುತ್ತಮವಾಗಿ ಕಾಣುವ ಕಲೆ.",
      cities: "ಪ್ಯಾರಿಸ್ · ಬೆಂಗಳೂರು",
      maisonLumiere: "ಮೈಸನ್ ಲುಮಿಯೆರ್",
    },
    nav: {
      ariaLabel: "ಮುಖ್ಯ ನ್ಯಾವಿಗೇಷನ್",
      home: "ಮುಖಪುಟ",
      women: "ಮಹಿಳೆಯರು",
      men: "ಪುರುಷರು",
      services: "ಸೇವೆಗಳು",
      ourStylists: "ನಮ್ಮ ಸ್ಟೈಲಿಸ್ಟ್‌ಗಳು",
      gallery: "ಗ್ಯಾಲರಿ",
      contact: "ಸಂಪರ್ಕ",
      portal: "ಪೋರ್ಟಲ್",
      clientPortal: "ಗ್ರಾಹಕ ಪೋರ್ಟಲ್",
      atelierStudio: "ಅಟೆಲಿಯರ್ ಸ್ಟುಡಿಯೋ",
      signOut: "ಸೈನ್ ಔಟ್",
      bookAppointment: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
      consultationQuiz: "ಸಲಹಾ ರಸಪ್ರಶ್ನೆ",
      toggleMenu: "ನ್ಯಾವಿಗೇಷನ್ ಮೆನು ತೆರೆಯಿರಿ",
      bookYourExperience: "ನಿಮ್ಮ ಅನುಭವವನ್ನು ಬುಕ್ ಮಾಡಿ",
      admin: "ನಿರ್ವಾಹಕ",
      adminPortal: "ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್",
    },
    language: {
      select: "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      english: "ಇಂಗ್ಲಿಷ್",
      kannada: "ಕನ್ನಡ",
    },
    footer: {
      description:
        "ಮಹಿಳೆಯರ ಕೌಚರ್ ಕೂದಲು ಹಾಗೂ ತ್ವಚೆಯ ಆರೈಕೆ ಮತ್ತು ಪುರುಷರ ನಿಖರ ಗ್ರೂಮಿಂಗ್ ಅನ್ನು ಒಗ್ಗೂಡಿಸುವ ಅಂತಾರಾಷ್ಟ್ರೀಯ ಯುನಿಸೆಕ್ಸ್ ಐಷಾರಾಮಿ ಸಲೂನ್.",
      instagram: "ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್",
      pinterest: "ಪಿಂಟರೆಸ್ಟ್",
      atelierExperiences: "ಅಟೆಲಿಯರ್ ಅನುಭವಗಳು",
      womensSuite: "ಮಹಿಳೆಯರ ಸಿಗ್ನೇಚರ್ ಸೂಟ್",
      mensAtelier: "ಪುರುಷರ ಗ್ರೂಮಿಂಗ್ ಅಟೆಲಿಯರ್",
      fullServiceMenu: "ಸಂಪೂರ್ಣ ಸೇವಾ ಮೆನು",
      personalConsultationQuiz: "ವೈಯಕ್ತಿಕ ಸಲಹಾ ರಸಪ್ರಶ್ನೆ",
      reserveAppointment: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಾಯ್ದಿರಿಸಿ",
      clientPortalLoyalty: "ಗ್ರಾಹಕ ಪೋರ್ಟಲ್ ಮತ್ತು ಲಾಯಲ್ಟಿ",
      maisonStandards: "ಮೈಸನ್ ಮಾನದಂಡಗಳು",
      standard1: "ವೈಯಕ್ತಿಕ ಉಪಹಾರ ಸೇವೆಯೊಂದಿಗೆ ಮಹಿಳೆಯರ ಮತ್ತು ಪುರುಷರ ಖಾಸಗಿ ಅಕೌಸ್ಟಿಕ್ ಸೂಟ್‌ಗಳು.",
      standard2: "ಪ್ರತಿ ಉಪಕರಣಕ್ಕೂ ಆಸ್ಪತ್ರೆ ದರ್ಜೆಯ ಆಟೋಕ್ಲೇವ್ ಕ್ರಿಮಿನಾಶಕ ವ್ಯವಸ್ಥೆ.",
      standard3: "ಉಚಿತ ಮರುನಿಗದಿ ಅಥವಾ ರದ್ದತಿಗಾಗಿ 12 ಗಂಟೆಗಳ ಮುಂಚಿತ ಸೂಚನೆ.",
      standard4: "ಯಾವುದೇ ರೂಪಾಂತರ ಚಿತ್ರಗಳನ್ನು ಪ್ರಕಟಿಸುವ ಮೊದಲು ಗ್ರಾಹಕರ ಒಪ್ಪಿಗೆಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ.",
      maisonInvitations: "ಮೈಸನ್ ಆಹ್ವಾನಗಳು",
      invitationsCopy: "ಋತುಮಾನದ ಸೇವಾ ಮುನ್ನೋಟಗಳು ಮತ್ತು ಖಾಸಗಿ ಲಾಯಲ್ಟಿ ಸವಲತ್ತುಗಳನ್ನು ಪಡೆಯಿರಿ.",
      invitationSuccess: "ಮೈಸನ್ ಲುಮಿಯೆರ್‌ಗೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ಖಾಸಗಿ ಆಹ್ವಾನವು ಬರುತ್ತಿದೆ.",
      emailPlaceholder: "ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸ",
      joinPrivateList: "ಖಾಸಗಿ ಪಟ್ಟಿಗೆ ಸೇರಿ",
      designedAroundYou: "ನಿಮಗಾಗಿಯೇ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ",
    },
    home: {
      heroAriaLabel: "ಲುಮಿಯೆರ್ ಮಹಿಳೆಯರ ಮತ್ತು ಪುರುಷರ ಸಲೂನ್ ಅನುಭವಗಳು",
      womenAlt: "ಲುಮಿಯೆರ್ ಮಹಿಳೆಯರ ಕೂದಲು ಮತ್ತು ಸೌಂದರ್ಯ ಭಾವಚಿತ್ರ",
      womenEyebrow: "ಮಹಿಳೆಯರ ವಿಶ್ರಾಂತಿ ಧಾಮ",
      womenHeading1: "ನಿಮ್ಮ ಸೌಂದರ್ಯ.",
      womenHeading2: "ನಿಮ್ಮ ವಿಶಿಷ್ಟ ಗುರುತು.",
      womenSubcopy: "ಸೌಂದರ್ಯ, ಸೊಬಗು ಮತ್ತು ರೂಪಾಂತರದ ಜಗತ್ತನ್ನು ಅನ್ವೇಷಿಸಿ.",
      exploreWomensServices: "ಮಹಿಳೆಯರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
      menAlt: "ಲುಮಿಯೆರ್ ಪುರುಷರ ನಿಖರ ಹೇರ್‌ಕಟ್ ಮತ್ತು ಗ್ರೂಮಿಂಗ್ ಭಾವಚಿತ್ರ",
      menEyebrow: "ಪುರುಷರ ಅಟೆಲಿಯರ್",
      menHeading1: "ಮರುರೂಪಿಸಿ",
      menHeading2: "ನಿಮ್ಮ ಶೈಲಿಯನ್ನು.",
      menSubcopy: "ನಿಖರ ಕಟಿಂಗ್. ಅಸಾಧಾರಣ ಗ್ರೂಮಿಂಗ್. ಅಪ್ರತಿಮ ಆತ್ಮವಿಶ್ವಾಸ.",
      exploreMensServices: "ಪುರುಷರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
      philosophyEyebrow: "ನಮ್ಮ ತತ್ವಶಾಸ್ತ್ರ",
      philosophyHeading1: "ಸಲೂನ್‌ಗಿಂತ ಮಿಗಿಲಾದುದು.",
      philosophyHeading2: "ಒಂದು ವೈಯಕ್ತಿಕ ಅಭಿವ್ಯಕ್ತಿ.",
      philosophyBody:
        "ಮಹಿಳೆಯರ ಕೌಚರ್ ಕೂದಲು ಹಾಗೂ ತ್ವಚೆಯ ಆರೈಕೆ ಮತ್ತು ಪುರುಷರ ವಿಶೇಷ ಗ್ರೂಮಿಂಗ್ ಎರಡೂ ಸಮಾನ ಗೌರವದೊಂದಿಗೆ ಸಹಬಾಳ್ವೆ ನಡೆಸುವ ಶಾಂತ ವಾಸ್ತುಶಿಲ್ಪದ ತಾಣವಾಗಿ ಲುಮಿಯೆರ್ ಅನ್ನು ರೂಪಿಸಲಾಗಿದೆ.",
      sanctuaryAlt: "ಮೈಸನ್ ಲುಮಿಯೆರ್ ಖಾಸಗಿ ವಿಶ್ರಾಂತಿ ಧಾಮ",
      bespokeDiagnostics: "ವೈಯಕ್ತಿಕ ತಪಾಸಣೆ",
      tailoredTo: "ನಿಮ್ಮ ಕೂದಲು, ತ್ವಚೆ ಮತ್ತು ಜೀವನಶೈಲಿಗೆ ತಕ್ಕಂತೆ",
      quizAriaLabel: "ವೈಯಕ್ತಿಕ ಸಲಹಾ ರಸಪ್ರಶ್ನೆ ತೆಗೆದುಕೊಳ್ಳಿ",
      womenSectionEyebrow: "ಮಹಿಳೆಯರಿಗಾಗಿ · ಹೇರ್‌ಕಟ್, ಕಲರಿಂಗ್, ಸ್ಟೈಲಿಂಗ್, ಫೇಶಿಯಲ್ ಮತ್ತು ಸ್ಪಾ",
      womenSectionTitle: "ಮಹಿಳೆಯರ ವಿಶೇಷ ಸೇವೆಗಳು",
      womenSectionSubtitle:
        "ಬೆಚ್ಚಗಿನ, ಸೂರ್ಯನ ಬೆಳಕು ಬೀಳುವ ಸೂಟ್‌ಗಳಲ್ಲಿ ಹೊಳೆಯುವ ವಿನ್ಯಾಸ, ರೇಷ್ಮೆಯಂತಹ ಮೃದುತ್ವ ಮತ್ತು ಪುನರುಜ್ಜೀವನಗೊಳಿಸುವ ತ್ವಚೆಯ ಆರೈಕೆ.",
      viewCompleteWomensMenu: "ಮಹಿಳೆಯರ ಸಂಪೂರ್ಣ ಮೆನು ನೋಡಿ",
      menSectionEyebrow: "ಪುರುಷರಿಗಾಗಿ · ನಿಖರ ಕಟ್ಸ್, ಗಡ್ಡ ಸ್ಟೈಲಿಂಗ್, ಫೇಶಿಯಲ್ ಮತ್ತು ನೆತ್ತಿಯ ಆರೈಕೆ",
      menSectionTitle: "ಪುರುಷರ ವಿಶೇಷ ಸೇವೆಗಳು",
      menSectionSubtitle:
        "ಖಾಸಗಿ ಎಸ್ಪ್ರೆಸೊ-ಟೋನ್ ಸೂಟ್‌ಗಳಲ್ಲಿ ನಿಖರ ಶೈಲಿಯ ಕಟಿಂಗ್, ಬಿಸಿ ಟವೆಲ್ ರೇಜರ್ ಗ್ರೂಮಿಂಗ್ ಮತ್ತು ಕ್ಲಿನಿಕಲ್ ತ್ವಚೆ ಚೇತರಿಕೆ.",
      exploreAll20MensServices: "ಎಲ್ಲಾ 20 ಪುರುಷರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
      fromPrefix: "ಆರಂಭಿಕ ದರ ",
      minSuffix: "ನಿಮಿಷ",
      book: "ಬುಕ್ ಮಾಡಿ",
      galleryEyebrow: "ನೈಜ ಗ್ರಾಹಕರ ಫಲಿತಾಂಶಗಳು",
      galleryTitle: "ಪ್ರಮುಖ ರೂಪಾಂತರಗಳು",
      galleryDisplayLabel: "ಗ್ಯಾಲರಿ ಪ್ರದರ್ಶನ",
      photoGallery: "ಫೋಟೋ ಗ್ಯಾಲರಿ",
      videoGallery: "ವೀಡಿಯೊ ಗ್ಯಾಲರಿ",
      photoGalleryCategories: "ಫೋಟೋ ಗ್ಯಾಲರಿ ವಿಭಾಗಗಳು",
      clientConsentVerified: "ಗ್ರಾಹಕರ ಒಪ್ಪಿಗೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
      viewAfter: "ನಂತರದ್ದನ್ನು ನೋಡಿ",
      compareBefore: "ಹಿಂದಿನದನ್ನು ಹೋಲಿಸಿ",
      ritualSuffix: "ಆರೈಕೆ",
      before: "ಮೊದಲು",
      after: "ನಂತರ",
      expertsEyebrow: "ಮಹಿಳೆಯರ ಮತ್ತು ಪುರುಷರ ಮಾಸ್ಟರ್ ನಿರ್ದೇಶಕರು",
      expertsTitle: "ನಮ್ಮ ಪರಿಣತರನ್ನು ಭೇಟಿ ಮಾಡಿ",
      expertsSubtitle:
        "ನಮ್ಮ ಹಿರಿಯ ಮಹಿಳಾ ಮತ್ತು ಪುರುಷ ಸ್ಟೈಲಿಸ್ಟ್‌ಗಳು, ಕಲರಿಸ್ಟ್‌ಗಳು ಮತ್ತು ತ್ವಚೆ ತಜ್ಞರೊಂದಿಗೆ ನೇರವಾಗಿ ಕಾಯ್ದಿರಿಸಿ.",
      bookWithPrefix: "",
      bookWithSuffix: " ಅವರೊಂದಿಗೆ ಬುಕ್ ಮಾಡಿ",
      testimonialsEyebrow: "ಪರಿಶೀಲಿತ ಅತಿಥಿ ಅಭಿಪ್ರಾಯಗಳು",
      testimonialsTitle: "ನಮ್ಮ ಅತಿಥಿಗಳ ಮಾತುಗಳು",
      verifiedReviewsBadge: "100% ಪರಿಶೀಲಿತ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ವಿಮರ್ಶೆಗಳು",
      verifiedVisit: "ಪರಿಶೀಲಿತ ಭೇಟಿ",
      privilegesEyebrow: "ಸವಲತ್ತುಗಳು ಮತ್ತು ಸದಸ್ಯತ್ವ",
      privilegesTitle: "ವಿಶೇಷ ಕೊಡುಗೆಗಳು ಮತ್ತು ಲುಮಿಯೆರ್ ಪ್ರೈವೆ",
      priveMembership: "ಲುಮಿಯೆರ್ ಪ್ರೈವೆ ಸದಸ್ಯತ್ವ",
      earnPointsTitle: "ಪ್ರತಿ ಭೇಟಿಯಲ್ಲೂ ಪಾಯಿಂಟ್‌ಗಳನ್ನು ಗಳಿಸಿ",
      priveDescription:
        "ಮಹಿಳೆಯರ ಮತ್ತು ಪುರುಷರ ಸೂಟ್‌ಗಳಲ್ಲಿ ಉಚಿತ ಸದಸ್ಯತ್ವ. ಪ್ರತಿ ₹100ಕ್ಕೆ 10 ಲಾಯಲ್ಟಿ ಪಾಯಿಂಟ್‌ಗಳು, ವಾರಾಂತ್ಯದ ಆದ್ಯತೆಯ ಸಮಯಗಳು ಮತ್ತು ಹುಟ್ಟುಹಬ್ಬದ ವಿಶೇಷ ಸೇವೆಗಳನ್ನು ಪಡೆಯಿರಿ.",
      joinPrive: "ಲುಮಿಯೆರ್ ಪ್ರೈವೆಗೆ ಸೇರಿ",
      finalHeadline1: "ನಿಮ್ಮ ಅತ್ಯಂತ",
      finalHeadline2: "ಅಸಾಧಾರಣ",
      finalHeadline3: "ರೂಪವನ್ನು ಪ್ರಕಟಿಸಿ.",
      finalSubtitle:
        "ನಿಮ್ಮ ಸಮಯಕ್ಕೆ ತಕ್ಕಂತೆ ರೂಪಿಸಲಾದ ಖಾಸಗಿ ಮಹಿಳೆಯರ ಸ್ಟೈಲಿಂಗ್ ಮತ್ತು ತ್ವಚೆಯ ಆರೈಕೆ ಅಥವಾ ಪುರುಷರ ವಿಶೇಷ ಗ್ರೂಮಿಂಗ್ ಸೆಷನ್ ಕಾಯ್ದಿರಿಸಿ.",
      bookAppointmentNow: "ಈಗಲೇ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
      takeConsultationQuiz: "ಸಲಹಾ ರಸಪ್ರಶ್ನೆ ತೆಗೆದುಕೊಳ್ಳಿ",
      visitMaison: "ಮೈಸನ್ ಲುಮಿಯೆರ್‌ಗೆ ಭೇಟಿ ನೀಡಿ",
      locationTitle: "ಸ್ಥಳ ಮತ್ತು ಕನ್ಸೀರ್ಜ್ ಸಮಯ",
      whatsappConcierge: "ವಾಟ್ಸಾಪ್ ಕನ್ಸೀರ್ಜ್:",
      flagshipMap: "ಇಂದಿರಾನಗರ ಫ್ಲ್ಯಾಗ್‌ಶಿಪ್ ನಕ್ಷೆ",
      openDirections: "ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್‌ನಲ್ಲಿ ದಿಕ್ಕುಗಳನ್ನು ತೆರೆಯಿರಿ",
      reserveYourSuite: "ನಿಮ್ಮ ಸೂಟ್ ಕಾಯ್ದಿರಿಸಿ",
      whyChooseUs: [
        {
          eyebrow: "01 · ಅನುಭವ",
          title: "ಶಾಂತ ಖಾಸಗಿ ಸೂಟ್‌ಗಳು",
          description:
            "ಯಾವುದೇ ಆತುರವಿಲ್ಲದೆ ಗಿಡಮೂಲಿಕೆ ಪಾನೀಯಗಳೊಂದಿಗೆ ಪ್ರಶಾಂತ ಅಲಬಾಸ್ಟರ್ ಸೂಟ್‌ಗಳಲ್ಲಿ ಚಿಂತನಶೀಲವಾಗಿ ನೀಡಲಾಗುವ ಸೇವೆಗಳು.",
        },
        {
          eyebrow: "02 · ಆಯ್ದ ಉತ್ಪನ್ನಗಳು",
          title: "ಶುದ್ಧ ಸಸ್ಯಜನ್ಯ ಸೂತ್ರೀಕರಣಗಳು",
          description:
            "ಮಿಲನ್, ಕ್ಯೋಟೋ ಮತ್ತು ಪ್ಯಾರಿಸ್‌ನಿಂದ ತಂದ ಸಣ್ಣ-ಬ್ಯಾಚ್, ಅಮೋನಿಯಾ-ಮುಕ್ತ ಗ್ಲಾಸ್‌ಗಳು ಮತ್ತು ತ್ವಚೆ-ಸ್ನೇಹಿ ಉತ್ಪನ್ನಗಳು.",
        },
        {
          eyebrow: "03 · ಕ್ಲಿನಿಕಲ್ ನೈರ್ಮಲ್ಯ",
          title: "ಆಸ್ಪತ್ರೆ ದರ್ಜೆಯ ಕ್ರಿಮಿನಾಶಕ",
          description:
            "ಆಟೋಕ್ಲೇವ್-ಕ್ರಿಮಿನಾಶಕ ಉಪಕರಣಗಳು, ಒಮ್ಮೆ-ಬಳಸುವ ಸಾವಯವ ಲಿನೆನ್‌ಗಳು ಮತ್ತು ಹೆಪಾ-ಶುದ್ಧೀಕರಿಸಿದ ಚಿಕಿತ್ಸಾ ಕೊಠಡಿಗಳು.",
        },
        {
          eyebrow: "04 · ಪರಿಣತ ಕೌಶಲ್ಯ",
          title: "ವಾಸ್ತುಶಿಲ್ಪ ಕಲಾತ್ಮಕತೆ",
          description:
            "ಮುಖದ ವಿನ್ಯಾಸಕ್ಕೆ ತಕ್ಕ ಕಟಿಂಗ್, ತ್ವಚೆ ತಪಾಸಣೆ ಮತ್ತು ಸಾಫ್ಟ್-ಎಡಿಟೋರಿಯಲ್ ಬಣ್ಣದ ತಂತ್ರಜ್ಞಾನದಲ್ಲಿ ತರಬೇತಿ ಪಡೆದ ಹಿರಿಯ ನಿರ್ದೇಶಕರು.",
        },
      ],
      offers: [
        {
          tag: "ಋತುಮಾನದ ಸವಲತ್ತು",
          title: "ದಿ ಲುಮಿನೆನ್ಸ್ ಡ್ಯುವೋ",
          subtitle:
            "ಒಂದೇ ಮಧ್ಯಾಹ್ನದಲ್ಲಿ ಸಿಗ್ನೇಚರ್ ಹೇರ್ ಸ್ಟೈಲಿಂಗ್ ಜೊತೆಗೆ ನಮ್ಮ ಸಿಗ್ನೇಚರ್ ಫೇಶಿಯಲ್ ಅನ್ನು ಜೋಡಿಸಿ ಮತ್ತು ದುಪ್ಪಟ್ಟು ಅಟೆಲಿಯರ್ ಲಾಯಲ್ಟಿ ಪಾಯಿಂಟ್‌ಗಳನ್ನು ಗಳಿಸಿ.",
          ctaLabel: "ಡ್ಯುವೋ ಕಾಯ್ದಿರಿಸಿ",
        },
        {
          tag: "ಅಟೆಲಿಯರ್ ಗಿಫ್ಟ್ ಕಾರ್ಡ್‌ಗಳು",
          title: "ಶಾಂತ ಆತ್ಮವಿಶ್ವಾಸವನ್ನು ಉಡುಗೊರೆಯಾಗಿ ನೀಡಿ",
          subtitle:
            "ಪ್ರತಿ ಕೂದಲು, ತ್ವಚೆ ಮತ್ತು ಉಗುರು ಆರೈಕೆ ಸೇವೆಯಲ್ಲಿ 12 ತಿಂಗಳ ಮಾನ್ಯತೆಯೊಂದಿಗೆ ಇಮೇಲ್ ಮೂಲಕ ತಕ್ಷಣದ ಡಿಜಿಟಲ್ ಗಿಫ್ಟ್ ವೋಚರ್‌ಗಳು.",
          code: "ಪ್ರಯತ್ನಿಸಿ GFT-LUXE-2026",
          ctaLabel: "ಗಿಫ್ಟ್ ಕಾರ್ಡ್ ಖರೀದಿಸಿ",
        },
      ],
      contact: {
        addressLine1: "42 ಮೈಸನ್ ಲುಮಿಯೆರ್, 100 ಫೀಟ್ ರೋಡ್, ಇಂದಿರಾನಗರ",
        addressLine2: "ಬೆಂಗಳೂರು, ಕರ್ನಾಟಕ 560038",
        coordinatesLabel: "12.9716° ಉ, 77.6412° ಪೂ · ವ್ಯಾಲೆಟ್ ಪಾರ್ಕಿಂಗ್ ಲಭ್ಯವಿದೆ",
        hours: [
          { days: "ಸೋಮವಾರ – ಶನಿವಾರ", time: "ಬೆಳಿಗ್ಗೆ 10:00 – ರಾತ್ರಿ 8:00" },
          { days: "ಭಾನುವಾರ", time: "ಅಟೆಲಿಯರ್ ಮರುಜೋಡಣೆಗಾಗಿ ಮುಚ್ಚಲಾಗಿದೆ" },
        ],
      },
    },
    common: {
      loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
      backToServices: "ಸೇವೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ",
      details: "ವಿವರಗಳು",
      bookNow: "ಈಗ ಬುಕ್ ಮಾಡಿ",
      selectService: "ಸೇವೆ ಆಯ್ಕೆಮಾಡಿ",
      searchTreatments: "ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ...",
      searchMensPlaceholder: "ಹೇರ್‌ಕಟ್, ಗಡ್ಡ, ಫೇಶಿಯಲ್ ಹುಡುಕಿ...",
      noTreatmentsMatch: "ನಿಮ್ಮ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಸೇವೆಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ",
      clearSearchHint: "ನಿಮ್ಮ ಹುಡುಕಾಟವನ್ನು ತೆರವುಗೊಳಿಸಿ ಅಥವಾ ಎಲ್ಲಾ ಆಯ್ಕೆಮಾಡಿ.",
      noMensMatch: "ಪುರುಷರ ಸೇವೆಗಳು ನಿಮ್ಮ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ",
      clearMensHint: "ಹುಡುಕಾಟವನ್ನು ತೆರವುಗೊಳಿಸಿ ಅಥವಾ ಎಲ್ಲಾ ವರ್ಗಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      all: "ಎಲ್ಲಾ",
      previous: "ಹಿಂದಿನದು",
      continue: "ಮುಂದುವರಿಸಿ",
      cancel: "ರದ್ದುಮಾಡಿ",
      save: "ಉಳಿಸಿ",
      submit: "ಸಲ್ಲಿಸಿ",
      close: "ಮುಚ್ಚಿ",
      signIn: "ಸೈನ್ ಇನ್",
      createAccount: "ಖಾತೆ ತೆರೆಯಿರಿ",
      email: "ಇಮೇಲ್",
      password: "ಪಾಸ್‌ವರ್ಡ್",
      phone: "ದೂರವಾಣಿ ಸಂಖ್ಯೆ",
      fullName: "ಪೂರ್ಣ ಹೆಸರು",
    },
    servicesPage: {
      eyebrow: "ಲುಮಿಯೆರ್ ಚಿಕಿತ್ಸಾ ಸೂಚಿ",
      titleMen: "ಪುರುಷರ ಗ್ರೂಮಿಂಗ್ ಮತ್ತು ಆರೈಕೆ",
      titleWomen: "ಮಹಿಳೆಯರ ಸೇವೆಗಳು ಮತ್ತು ಆರೈಕೆ",
      titleAll: "ಎಲ್ಲಾ ಸಲೂನ್ ಸೇವೆಗಳು",
      subtitle: "ಪ್ರತಿ ಸೆಷನ್ ವೈಯಕ್ತಿಕ ತಪಾಸಣೆ ಮತ್ತು ನಂತರದ ಆರೈಕೆ ಮಾರ್ಗದರ್ಶನವನ್ನು ಒಳಗೊಂಡಿರುತ್ತದೆ.",
      expWomen: "ಮಹಿಳೆಯರ ಅನುಭವ",
      expMen: "ಪುರುಷರ ಅನುಭವ",
      expAll: "ಎಲ್ಲಾ ಸೇವೆಗಳು",
    },
    menServicesPage: {
      eyebrow: "ಲುಮಿಯೆರ್ · ಪುರುಷರ ಗ್ರೂಮಿಂಗ್ ಅಟೆಲಿಯರ್",
      title1: "ನಿಖರ ಕಟಿಂಗ್.",
      title2: "ಅಸಾಧಾರಣ ಗ್ರೂಮಿಂಗ್.",
      subtitle:
        "ಖಾಸಗಿ ಎಸ್ಪ್ರೆಸೊ-ಟೋನ್ ಸೂಟ್‌ಗಳಲ್ಲಿ ವಾಸ್ತುಶಿಲ್ಪ ಹೇರ್‌ಕಟ್‌ಗಳು, ಸ್ಟ್ರೈಟ್-ರೇಜರ್ ಗಡ್ಡ ವಿನ್ಯಾಸ, ಕ್ಲಿನಿಕಲ್ ತ್ವಚೆ ಚಿಕಿತ್ಸೆಗಳು ಮತ್ತು ಎಕ್ಸಿಕ್ಯುಟಿವ್ ಪ್ಯಾಕೇಜ್‌ಗಳ ನಮ್ಮ ಸಂಪೂರ್ಣ ಮೆನುವನ್ನು ಅನ್ವೇಷಿಸಿ.",
      startBooking: "ಪುರುಷರ ಬುಕಿಂಗ್ ಪ್ರಾರಂಭಿಸಿ",
      exploreWomen: "ಮಹಿಳೆಯರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
      imageAlt: "ಲುಮಿಯೆರ್ ಪುರುಷರ ಗ್ರೂಮಿಂಗ್",
      tailoredMenu: "ವಿಶೇಷ ಪುರುಷರ ಮೆನು",
      curatedRitualsSuffix: "ಆಯ್ದ ಗ್ರೂಮಿಂಗ್ ಸೇವೆಗಳು",
    },
    serviceDetail: {
      notFound: "ಸೇವೆ ಕಂಡುಬಂದಿಲ್ಲ",
      notActive: "ಈ ಸೇವೆಯು ಇನ್ನು ಮುಂದೆ ಸಕ್ರಿಯವಾಗಿಲ್ಲದಿರಬಹುದು.",
      ritualSuffix: "ಆರೈಕೆ",
      dedicatedPrefix: "ಮೀಸಲಾದ",
      dedicatedSuffix: "-ನಿಮಿಷಗಳ ಖಾಸಗಿ ಸೂಟ್ ಸೆಷನ್",
      sterilizationFeature: "ಆಸ್ಪತ್ರೆ ದರ್ಜೆಯ ಕ್ರಿಮಿನಾಶಕ ಮತ್ತು ಶುದ್ಧ ಸಸ್ಯಜನ್ಯ ಸೂತ್ರೀಕರಣಗಳು",
      pricingFeature: "ಯಾವುದೇ ಗುಪ್ತ ಶುಲ್ಕಗಳಿಲ್ಲದೆ ಸರ್ವರ್-ಪರಿಶೀಲಿತ ದರ",
      assignedSpecialists: "ನಿಯೋಜಿತ ತಜ್ಞರು",
      personalizeViaQuiz: "ರಸಪ್ರಶ್ನೆ ಮೂಲಕ ವೈಯಕ್ತೀಕರಿಸಿ",
    },
    quizPage: {
      eyebrow: "ವೈಯಕ್ತಿಕ ತಪಾಸಣೆ",
      title: "ಸೌಂದರ್ಯ ಸಲಹಾ ರಸಪ್ರಶ್ನೆ",
      subtitle:
        "ನಿಮ್ಮ ಕೂದಲಿನ ವಿನ್ಯಾಸ, ತ್ವಚೆಯ ಸೂಕ್ಷ್ಮತೆ ಮತ್ತು ಸೌಂದರ್ಯ ಗುರಿಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ. ನಿಮ್ಮ ಆಗಮನದ ಮೊದಲು ಸ್ಟೈಲಿಸ್ಟ್ ಈ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.",
      stepOf: "ಹಂತ {step} / 4",
      completeSuffix: "% ಪೂರ್ಣಗೊಂಡಿದೆ",
      step1Title: "ನಿಮ್ಮ ಕೂದಲನ್ನು ನೀವು ಹೇಗೆ ವಿವರಿಸುತ್ತೀರಿ?",
      step1Sub: "ನಿಮ್ಮ ನೈಸರ್ಗಿಕ ಕೂದಲಿಗೆ ಹತ್ತಿರವಾದ ವಿನ್ಯಾಸವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      step2Title: "ನಿಮ್ಮ ತ್ವಚೆಯ ಪ್ರಕಾರ ಯಾವುದು?",
      step2Sub: "ಸಸ್ಯಜನ್ಯ ಸಕ್ರಿಯ ಪದಾರ್ಥಗಳನ್ನು ಸರಿಹೊಂದಿಸಲು ನಮ್ಮ ತಜ್ಞರಿಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
      step3Title: "ಬಯಸಿದ ಶೈಲಿ ಮತ್ತು ಗಮನ",
      preferredCategories: "ಆದ್ಯತೆಯ ಸೇವಾ ವಿಭಾಗಗಳು",
      step4Title: "ಪ್ರಮುಖ ಸಮಸ್ಯೆಗಳು ಮತ್ತು ಸ್ಟೈಲಿಸ್ಟ್ ಟಿಪ್ಪಣಿಗಳು",
      step4Sub: "ಯಾವುದೇ ಸೂಕ್ಷ್ಮತೆಗಳು, ಆದ್ಯತೆಗಳು ಅಥವಾ ಮುಂಬರುವ ಸಂದರ್ಭಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      notesLabel: "ಅಲರ್ಜಿಗಳು, ಸುಗಂಧ ಆದ್ಯತೆಗಳು ಅಥವಾ ಪ್ರೇರಣಾ ಟಿಪ್ಪಣಿಗಳು",
      notesPlaceholder:
        "ಉದಾ. ಸಿಟ್ರಸ್ ತೈಲಗಳಿಗೆ ಸೂಕ್ಷ್ಮತೆ ಇದೆ; ಸಂಜೆಯ ಕಾರ್ಯಕ್ರಮಕ್ಕಾಗಿ ಸಿದ್ಧತೆ...",
      savedTitle: "ನಿಮ್ಮ ಸಲಹಾ ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗಿದೆ",
      savedSubAuth: "ಮುಂಬರುವ ಎಲ್ಲಾ ಭೇಟಿಗಳಿಗಾಗಿ ನಿಮ್ಮ ಗ್ರಾಹಕ ಪೋರ್ಟಲ್ ಪ್ರೊಫೈಲ್‌ಗೆ ನೇರವಾಗಿ ಉಳಿಸಲಾಗಿದೆ.",
      savedSubGuest: "ನಿಮ್ಮ ಸೆಷನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ—ಬುಕಿಂಗ್‌ನ 5ನೇ ಹಂತದಲ್ಲಿ ಸುಲಭವಾಗಿ ಲಗತ್ತಿಸಿ.",
      hairLabel: "ಕೂದಲು",
      skinLabel: "ತ್ವಚೆ",
      desiredLookLabel: "ಬಯಸಿದ ನೋಟ",
      notSpecified: "ನಮೂದಿಸಲಾಗಿಲ್ಲ",
      tailored: "ವೈಯಕ್ತೀಕರಿಸಿದ",
      recommendedTitle: "ನಿಮಗಾಗಿ ಶಿಫಾರಸು ಮಾಡಲಾದ ಸೇವೆಗಳು",
      proceedToBooking: "ಬುಕಿಂಗ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ",
      retakeQuiz: "ಮತ್ತೆ ರಸಪ್ರಶ್ನೆ ತೆಗೆದುಕೊಳ್ಳಿ",
      personalizing: "ವೈಯಕ್ತೀಕರಿಸಲಾಗುತ್ತಿದೆ...",
      saveAndView: "ಉಳಿಸಿ ಮತ್ತು ಶಿಫಾರಸುಗಳನ್ನು ನೋಡಿ",
    },
    bookingPage: {
      title: "ನಿಮ್ಮ ಸೆಷನ್ ಕಾಯ್ದಿರಿಸಿ",
      subtitle: "ನಿಮ್ಮ ಸೂಟ್, ತಜ್ಞರು, ದಿನಾಂಕ ಮತ್ತು ಸಮಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      steps: ["ಸೇವೆಗಳು", "ಸ್ಟೈಲಿಸ್ಟ್", "ದಿನಾಂಕ", "ಸಮಯ", "ವಿವರಗಳು", "ಪರಿಶೀಲನೆ", "ದೃಢೀಕರಿಸಲಾಗಿದೆ"],
      chooseExperience: "ಅಟೆಲಿಯರ್ ಅನುಭವವನ್ನು ಆರಿಸಿ",
      womensExperience: "ಮಹಿಳೆಯರ ವಿಶ್ರಾಂತಿ ಧಾಮ",
      mensExperience: "ಪುರುಷರ ಅಟೆಲಿಯರ್",
      allServices: "ಎಲ್ಲಾ ಸೇವೆಗಳು",
      selectServicesTitle: "ನಿಮ್ಮ ಸೇವೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      selectServicesSub: "ನಿಮ್ಮ ಸೆಷನ್‌ಗಾಗಿ ಒಂದು ಅಥವಾ ಹೆಚ್ಚಿನ ಸೇವೆಗಳನ್ನು ಆರಿಸಿ.",
      selectStylistTitle: "ನಿಮ್ಮ ತಜ್ಞರನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      anyAvailableStylist: "ಲಭ್ಯವಿರುವ ಯಾವುದೇ ತಜ್ಞರು",
      anyAvailableDesc: "ಲಭ್ಯವಿರುವ ನಮ್ಮ ಮುಂದಿನ ಮಾಸ್ಟರ್ ಸ್ಟೈಲಿಸ್ಟ್ ಅವರೊಂದಿಗೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಜೋಡಿಸಿ.",
      selectDateTitle: "ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      selectDateSub: "ಲಭ್ಯವಿರುವ ದಿನಾಂಕವನ್ನು ಆರಿಸಿ (ಭಾನುವಾರ ರಜೆ).",
      sundayClosed: "ಮುಚ್ಚಲಾಗಿದೆ",
      selectTimeTitle: "ಸಮಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      noSlotsAvailable: "ಈ ದಿನಾಂಕದಲ್ಲಿ ಖಾಲಿ ಸಮಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ದಿನವನ್ನು ಪ್ರಯತ್ನಿಸಿ.",
      yourDetailsTitle: "ಅತಿಥಿ ವಿವರಗಳು",
      consultationNotesLabel: "ಸಲಹಾ ಟಿಪ್ಪಣಿಗಳು (ಐಚ್ಛಿಕ)",
      consultationNotesPlaceholder: "ಕೂದಲು/ತ್ವಚೆಯ ಆದ್ಯತೆಗಳು, ವಿಶೇಷ ಸಂದರ್ಭಗಳು ಅಥವಾ ವಿನಂತಿಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ...",
      attachQuizLabel: "ಉಳಿಸಿದ ಸಲಹಾ ರಸಪ್ರಶ್ನೆ ಪ್ರೊಫೈಲ್ ಲಗತ್ತಿಸಿ",
      reminderConsentLabel: "ಬುಕಿಂಗ್ ದೃಢೀಕರಣ ಮತ್ತು ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಜ್ಞಾಪನೆ ಕಳುಹಿಸಿ",
      marketingConsentLabel: "ಋತುಮಾನದ ಲುಮಿಯೆರ್ ಆಹ್ವಾನಗಳನ್ನು ಪಡೆಯಿರಿ",
      reviewTitle: "ಬುಕಿಂಗ್ ಪರಿಶೀಲಿಸಿ",
      giftCardLabel: "ಗಿಫ್ಟ್ ಕಾರ್ಡ್ ಕೋಡ್ (ಐಚ್ಛಿಕ)",
      giftCardPlaceholder: "ಕೋಡ್ ನಮೂದಿಸಿ (ಉದಾ. GFT-LUXE-2026)",
      apply: "ಅನ್ವಯಿಸಿ",
      payNowLabel: "ಈಗಲೇ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ (ಅಥವಾ ಸಲೂನ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ)",
      confirmBooking: "ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಿ",
      confirming: "ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...",
      confirmedTitle: "ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
      bookingRefLabel: "ಬುಕಿಂಗ್ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ",
      addToCalendar: "ಕ್ಯಾಲೆಂಡರ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ (.ics)",
      bookAnother: "ಮತ್ತೊಂದು ಭೇಟಿ ಬುಕ್ ಮಾಡಿ",
      viewPortal: "ಗ್ರಾಹಕ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನೋಡಿ",
      selectedSummary: "ಬುಕಿಂಗ್ ಸಾರಾಂಶ",
      totalDuration: "ಒಟ್ಟು ಅವಧಿ",
      totalAmount: "ಒಟ್ಟು ಮೊತ್ತ",
      back: "ಹಿಂದೆ",
      next: "ಮುಂದಿನ ಹಂತ",
    },
    portalPage: {
      loadingPortal: "ಪೋರ್ಟಲ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
      privateAccess: "ಲುಮಿಯೆರ್ ಖಾಸಗಿ ಪ್ರವೇಶ",
      clientPortalTitle: "ಲುಮಿಯೆರ್ ಗ್ರಾಹಕ ಪೋರ್ಟಲ್",
      createProfileTitle: "ಲುಮಿಯೆರ್ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ",
      authSubtitle:
        "ಮಹಿಳೆಯರ ಮತ್ತು ಪುರುಷರ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು, ಲುಮಿಯೆರ್ ಪ್ರೈವೆ ಬಹುಮಾನಗಳು, ಸಲಹಾ ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ಗಿಫ್ಟ್ ವೋಚರ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ.",
      newGuestLink: "ಹೊಸ ಅತಿಥಿಯೇ? ನಿಮ್ಮ ಗ್ರಾಹಕ ಪೋರ್ಟಲ್ ಖಾತೆ ತೆರೆಯಿರಿ",
      alreadyRegisteredLink: "ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಿದ್ದೀರಾ? ಸೈನ್ ಇನ್ ಮಾಡಿ",
      quickDemoClient: "ತ್ವರಿತ ಡೆಮೊ ಗ್ರಾಹಕ",
      fillDemoClient: "ಡೆಮೊ ಗ್ರಾಹಕ ವಿವರ ಭರ್ತಿ ಮಾಡಿ (9820144120)",
      staffOrAdmin: "ಸಿಬ್ಬಂದಿ ಅಥವಾ ನಿರ್ವಾಹಕರೇ?",
      signInAtStudio: "ಅಟೆಲಿಯರ್ ಸ್ಟುಡಿಯೋದಲ್ಲಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
      marketingOptIn: "ಋತುಮಾನದ ಆಹ್ವಾನಗಳು ಮತ್ತು ಲಾಯಲ್ಟಿ ಮಾಹಿತಿಗಳನ್ನು ಪಡೆಯಿರಿ",
      welcomeBack: "ಲುಮಿಯೆರ್ ಪ್ರೈವೆ · ಮರಳಿ ಸ್ವಾಗತ,",
      clientSanctuary: "ಗ್ರಾಹಕ ತಾಣ",
      tabs: {
        appointments: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು",
        quiz: "ಶೈಲಿ ಮತ್ತು ತ್ವಚೆ ಪ್ರೊಫೈಲ್",
        loyalty: "ಲುಮಿಯೆರ್ ಪ್ರೈವೆ",
        gifts: "ಗಿಫ್ಟ್ ಕಾರ್ಡ್‌ಗಳು",
      },
      openAdminStudio: "ಅಡ್ಮಿನ್ ಸ್ಟುಡಿಯೋ ತೆರೆಯಿರಿ",
      forHerSuite: "ಮಹಿಳೆಯರಿಗಾಗಿ · ಐವರಿ ಸೂಟ್",
      exploreBookWomen: "ಮಹಿಳೆಯರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ಬುಕ್ ಮಾಡಿ",
      forHimAtelier: "ಪುರುಷರಿಗಾಗಿ · ಎಸ್ಪ್ರೆಸೊ ಅಟೆಲಿಯರ್",
      exploreBookMen: "ಪುರುಷರ ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ಬುಕ್ ಮಾಡಿ",
      bookArrow: "ಬುಕ್ →",
      exploreArrow: "ಅನ್ವೇಷಿಸಿ →",
      upcomingReservations: "ಮುಂಬರುವ ಬುಕಿಂಗ್‌ಗಳು",
      newBooking: "+ ಹೊಸ ಬುಕಿಂಗ್",
      noUpcoming: "ಮುಂಬರುವ ಯಾವುದೇ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ನಿಗದಿಯಾಗಿಲ್ಲ.",
      withStylist: "ಜೊತೆಗೆ",
      reschedule: "ಮರುನಿಗದಿ ಮಾಡಿ",
      visitHistory: "ಭೇಟಿಯ ಇತಿಹಾಸ",
      noPast: "ಹಿಂದಿನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಇನ್ನೂ ಇಲ್ಲ.",
      leaveReview: "ವಿಮರ್ಶೆ ಬರೆಯಿರಿ",
      consultationProfileTitle: "ಸೌಂದರ್ಯ ಸಲಹಾ ಪ್ರೊಫೈಲ್",
      consultationProfileSub: "ಪ್ರತಿ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗೂ ಮುನ್ನ ನಿಮ್ಮ ಸ್ಟೈಲಿಸ್ಟ್‌ಗೆ ಖಾಸಗಿಯಾಗಿ ಹಂಚಿಕೊಳ್ಳಲಾಗುತ್ತದೆ.",
      updateQuiz: "ಸಲಹಾ ರಸಪ್ರಶ್ನೆ ನವೀಕರಿಸಿ",
      hairType: "ಕೂದಲಿನ ಪ್ರಕಾರ",
      skinType: "ತ್ವಚೆಯ ಪ್ರಕಾರ",
      desiredLook: "ಬಯಸಿದ ನೋಟ",
      concerns: "ಸಮಸ್ಯೆಗಳು",
      noneNoted: "ಏನೂ ನಮೂದಿಸಿಲ್ಲ",
      allergiesPrefs: "ಅಲರ್ಜಿಗಳು ಮತ್ತು ಆದ್ಯತೆಗಳು",
      noQuizYet: "ನೀವು ಇನ್ನೂ ನಿಮ್ಮ ಸಲಹಾ ರಸಪ್ರಶ್ನೆಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿಲ್ಲ. ಮುಂದಿನ ಭೇಟಿಯನ್ನು ವೈಯಕ್ತೀಕರಿಸಲು 60 ಸೆಕೆಂಡ್ ತೆಗೆದುಕೊಳ್ಳಿ.",
      privilegeTier: "ಅಟೆಲಿಯರ್ ವಿಶೇಷ ಹಂತ",
      availableBalance: "ಲಭ್ಯವಿರುವ ಬ್ಯಾಲೆನ್ಸ್",
      pointsSuffix: "ಪಾಯಿಂಟ್ಸ್",
      redeemReward: "ಬಹುಮಾನ ಪಡೆಯಿರಿ",
      pointsActivity: "ಪಾಯಿಂಟ್‌ಗಳ ಚಟುವಟಿಕೆ",
      sendGiftCard: "ಡಿಜಿಟಲ್ ಗಿಫ್ಟ್ ಕಾರ್ಡ್ ಕಳುಹಿಸಿ",
      recipientEmail: "ಸ್ವೀಕರಿಸುವವರ ಇಮೇಲ್",
      valueLabel: "ಮೌಲ್ಯ",
      issueGiftVoucher: "ಗಿಫ್ಟ್ ವೋಚರ್ ನೀಡಿ",
      checkVoucherBalance: "ವೋಚರ್ ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ",
      check: "ಪರಿಶೀಲಿಸಿ",
      yourDigitalVouchers: "ನಿಮ್ಮ ಡಿಜಿಟಲ್ ವೋಚರ್‌ಗಳು",
      noVouchers: "ಇನ್ನೂ ಯಾವುದೇ ಗಿಫ್ಟ್ ವೋಚರ್‌ಗಳನ್ನು ಖರೀದಿಸಿಲ್ಲ ಅಥವಾ ಸ್ವೀಕರಿಸಿಲ್ಲ.",
      atelierGiftCard: "ಅಟೆಲಿಯರ್ ಗಿಫ್ಟ್ ಕಾರ್ಡ್",
      remainingBalance: "ಉಳಿದ ಬ್ಯಾಲೆನ್ಸ್",
      forLabel: "ಯಾರಿಗಾಗಿ:",
      expLabel: "ಮುಕ್ತಾಯ:",
      rescheduleModalTitle: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮರುನಿಗದಿ ಮಾಡಿ",
      confirmReschedule: "ಮರುನಿಗದಿ ದೃಢೀಕರಿಸಿ",
      reviewModalTitle: "ನಿಮ್ಮ ಅನುಭವವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ",
      ratingLabel: "ರೇಟಿಂಗ್",
      commentLabel: "ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ",
      consentGalleryLabel: "ರೂಪಾಂತರ ಗ್ಯಾಲರಿಯಲ್ಲಿ ನನ್ನ ವಿಮರ್ಶೆಯನ್ನು ಪ್ರದರ್ಶಿಸಲು ಲುಮಿಯೆರ್‌ಗೆ ಅನುಮತಿ ನೀಡಿ",
      submitReview: "ವಿಮರ್ಶೆ ಸಲ್ಲಿಸಿ",
    },
    adminPage: {
      studioLabel: "ಲುಮಿಯೆರ್ ಅಟೆಲಿಯರ್ ಸ್ಟುಡಿಯೋ",
      signInTitle: "ಸಿಬ್ಬಂದಿ ಮತ್ತು ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್",
      signInSub: "ಬುಕಿಂಗ್‌ಗಳು, ಸೇವೆಗಳ ಪಟ್ಟಿ, ಸ್ಟೈಲಿಸ್ಟ್ ವೇಳಾಪಟ್ಟಿ, ಗ್ರಾಹಕ CRM ಮತ್ತು ವಿಮರ್ಶೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.",
      quickDemoLogins: "ತ್ವರಿತ ಡೆಮೊ ವಿವರಗಳು",
      dashboardTitle: "ಅಟೆಲಿಯರ್ ಕಾರ್ಯಾಚರಣೆ ಸ್ಟುಡಿಯೋ",
      manualApprovalOn: "ಹಸ್ತಚಾಲಿತ ಅನುಮೋದನೆ: ಚಾಲನೆಯಲ್ಲಿದೆ",
      instantConfirmOn: "ತಕ್ಷಣದ ದೃಢೀಕರಣ: ಚಾಲನೆಯಲ್ಲಿದೆ",
      tabs: {
        appointments: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು",
        services: "ಸೇವೆಗಳು",
        staff: "ಸ್ಟೈಲಿಸ್ಟ್‌ಗಳು",
        crm: "ಗ್ರಾಹಕ CRM",
        reviews: "ವಿಮರ್ಶೆಗಳು",
      },
      totalBookings: "ಒಟ್ಟು ಬುಕಿಂಗ್‌ಗಳು",
      confirmedRevenue: "ದೃಢೀಕೃತ ಆದಾಯ",
      activeClients: "ಸಕ್ರಿಯ ಗ್ರಾಹಕರು",
      avgRating: "ಸರಾಸರಿ ರೇಟಿಂಗ್",
    },
  },
};

export interface CuratedCardCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export const WOMEN_CURATED_KN: Record<string, CuratedCardCopy> = {
  "w-haircut": {
    eyebrow: "ಹೇರ್‌ಕಟ್ ಮತ್ತು ಸ್ಟೈಲಿಂಗ್",
    title: "ಸಿಗ್ನೇಚರ್ ಹೇರ್ ಸ್ಟೈಲಿಂಗ್",
    subtitle: "ನಿಮ್ಮ ಮುಖದ ವಿನ್ಯಾಸಕ್ಕೆ ತಕ್ಕಂತೆ ನಿಖರ ಕಟ್, ಕೆರಾಟಿನ್ ಮಿಸ್ಟ್ ಮತ್ತು ರೇಷ್ಮೆಯಂತಹ ಸಿಲ್ಕ್ ಬ್ಲೋಔಟ್.",
  },
  "w-colour": {
    eyebrow: "ಕಲರಿಂಗ್ ಮತ್ತು ಗ್ಲಾಸ್",
    title: "ಸಿಲ್ಕ್ ಗ್ಲಾಸ್ ಮತ್ತು ಬಾಲೆಯಾಜ್ ರಿಫ್ರೆಶ್",
    subtitle: "ನೈಸರ್ಗಿಕ ಬೆಳವಣಿಗೆಗೆ ತಕ್ಕಂತೆ ಅಮೋನಿಯಾ-ಮುಕ್ತ ಬಹು-ವರ್ಣದ ಹೊಳಪು ಮತ್ತು ಕ್ಯೂಟಿಕಲ್ ಸೀಲಿಂಗ್.",
  },
  "w-facial": {
    eyebrow: "ಫೇಶಿಯಲ್ ಮತ್ತು ಬೊಟಾನಿಕಲ್ ಸ್ಪಾ",
    title: "ಸಿಗ್ನೇಚರ್ ಫೇಶಿಯಲ್",
    subtitle: "ಕ್ಲಿನಿಕಲ್ ಸಸ್ಯಜನ್ಯ ಪುನರುಜ್ಜೀವನ, ಲಿಂಫಾಟಿಕ್ ಮಸಾಜ್ ಮತ್ತು ಪೆಪ್ಟೈಡ್ ಪೋಷಣೆ.",
  },
  "w-makeup": {
    eyebrow: "ಎಡಿಟೋರಿಯಲ್ ಮೇಕಪ್ ಮತ್ತು ಉಗುರುಗಳು",
    title: "ಪಾರ್ಟಿ ಮೇಕಪ್ ಮತ್ತು ನೇಲ್ ಅಟೆಲಿಯರ್",
    subtitle: "ಸಾಫ್ಟ್-ಎಡಿಟೋರಿಯಲ್ ಮೇಕಪ್ ಕಲೆ ಮತ್ತು ಶಾಂಪೇನ್ ಅಥವಾ ಎಸ್ಪ್ರೆಸೊ ಜೆಲ್ ಮ್ಯಾನಿಕ್ಯೂರ್.",
  },
};

export const MEN_CURATED_KN: Record<string, CuratedCardCopy> = {
  "m-cut": {
    eyebrow: "ನಿಖರ ಹೇರ್‌ಕಟ್‌ಗಳು",
    title: "ಪ್ರೀಮಿಯಂ ಹೇರ್‌ಕಟ್",
    subtitle: "ನಿರ್ದೇಶಕ ಮಟ್ಟದ ಸಲಹೆ, ನಿಖರ ಕತ್ತರಿ ಟೇಪರಿಂಗ್, ಬಿಸಿ ಟವೆಲ್ ಮಸಾಜ್ ಮತ್ತು ಮ್ಯಾಟ್ ಸಸ್ಯಜನ್ಯ ಸ್ಟೈಲಿಂಗ್.",
  },
  "m-beard": {
    eyebrow: "ಗಡ್ಡ ಸ್ಟೈಲಿಂಗ್ ಮತ್ತು ಗ್ರೂಮಿಂಗ್",
    title: "ಹೇರ್‌ಕಟ್ + ಗಡ್ಡ ಕಾಂಬೋ",
    subtitle: "ನಮ್ಮ ವಿಶೇಷ ಹೇರ್‌ಕಟ್ ಜೊತೆಗೆ ಬಿಸಿ ಟವೆಲ್ ಗಡ್ಡ ವಿನ್ಯಾಸ ಮತ್ತು ಸ್ಟ್ರೈಟ್-ರೇಜರ್ ಶೇವಿಂಗ್.",
  },
  "m-facial": {
    eyebrow: "ಪುರುಷರ ಫೇಶಿಯಲ್ ಮತ್ತು ಸ್ಪಾ",
    title: "ಡೀಪ್ ಕ್ಲೆನ್ಸಿಂಗ್ ಫೇಶಿಯಲ್",
    subtitle: "ಬ್ಯಾಂಬೂ ಚಾರ್ಕೋಲ್ ಡಿಟಾಕ್ಸ್ ಮಾಸ್ಕ್, ಅಲ್ಟ್ರಾಸಾನಿಕ್ ರಂಧ್ರ ಶುದ್ಧೀಕರಣ ಮತ್ತು ಶಾಂತಗೊಳಿಸುವ ತ್ವಚೆ ಆರೈಕೆ.",
  },
  "m-hair-treatment": {
    eyebrow: "ಪ್ರೀಮಿಯಂ ಪ್ಯಾಕೇಜ್‌ಗಳು",
    title: "ಎಕ್ಸಿಕ್ಯುಟಿವ್ ಗ್ರೂಮಿಂಗ್ ಪ್ಯಾಕೇಜ್",
    subtitle: "ಪ್ರಯಾಣ ಮತ್ತು ಬೋರ್ಡ್‌ರೂಮ್ ಸಿದ್ಧತೆಗಾಗಿ ಪ್ರೀಮಿಯಂ ಹೇರ್‌ಕಟ್, ಗಡ್ಡ ಸ್ಟೈಲಿಂಗ್ ಮತ್ತು ಚಾರ್ಕೋಲ್ ಡಿಟಾಕ್ಸ್ ಫೇಶಿಯಲ್.",
  },
};

export const CATEGORY_KN: Record<string, string> = {
  All: "ಎಲ್ಲಾ",
  Hair: "ಕೂದಲು",
  Skin: "ತ್ವಚೆ",
  Nails: "ಉಗುರುಗಳು",
  Makeup: "ಮೇಕಪ್",
  "Hair Services": "ಕೂದಲಿನ ಸೇವೆಗಳು",
  "Beard & Grooming": "ಗಡ್ಡ ಮತ್ತು ಗ್ರೂಮಿಂಗ್",
  "Skin & Facial": "ತ್ವಚೆ ಮತ್ತು ಫೇಶಿಯಲ್",
  "Premium Packages": "ಪ್ರೀಮಿಯಂ ಪ್ಯಾಕೇಜ್‌ಗಳು",
  "Additional Grooming": "ಹೆಚ್ಚುವರಿ ಗ್ರೂಮಿಂಗ್",
};

export const CATEGORY_SUBTITLES_KN: Record<string, string> = {
  "Hair Services": "ನಿಖರ ಕತ್ತರಿ ವಿನ್ಯಾಸ, ಪುನರುಜ್ಜೀವನಗೊಳಿಸುವ ನೆತ್ತಿಯ ಆರೈಕೆ ಮತ್ತು ನೈಸರ್ಗಿಕ ಬಣ್ಣದ ಮಿಶ್ರಣ.",
  "Beard & Grooming": "ಸ್ಟ್ರೈಟ್-ರೇಜರ್ ರೇಖೆಗಳ ನಿಖರತೆ, ಯೂಕಲಿಪ್ಟಸ್ ಬಿಸಿ-ಟವೆಲ್ ಸುತ್ತು ಮತ್ತು ಸಂಪೂರ್ಣ ಗ್ರೂಮಿಂಗ್ ಕಾಂಬೋಗಳು.",
  "Skin & Facial": "ಡಿಟಾಕ್ಸಿಫೈಯಿಂಗ್ ಚಾರ್ಕೋಲ್ ಫೇಶಿಯಲ್‌ಗಳು, ಟ್ಯಾನ್ ನಿವಾರಣೆ ಮತ್ತು ಕ್ಲಿನಿಕಲ್ ತ್ವಚೆ ಚೇತರಿಕೆ.",
  "Premium Packages": "ಖಾಸಗಿ ಎಸ್ಪ್ರೆಸೊ ಸೂಟ್‌ಗಳಲ್ಲಿ ಆಯ್ದ ಬಹು-ಸೇವಾ ಎಕ್ಸಿಕ್ಯುಟಿವ್ ಮತ್ತು ಮೇಕ್‌ಓವರ್ ಅನುಭವಗಳು.",
};

export const SERVICE_KN: Record<string, { name: string; description: string }> = {
  // Women's seeded services
  "Signature Hair Styling": {
    name: "ಸಿಗ್ನೇಚರ್ ಹೇರ್ ಸ್ಟೈಲಿಂಗ್",
    description: "ನಿಮ್ಮ ಮುಖದ ವಿನ್ಯಾಸ ಮತ್ತು ನೈಸರ್ಗಿಕ ಚಲನೆಗೆ ತಕ್ಕಂತೆ ಕಟ್, ಕೆರಾಟಿನ್ ಮಿಸ್ಟ್ ಮತ್ತು ಸಿಲ್ಕ್ ಬ್ಲೋಔಟ್.",
  },
  "Signature Facial": {
    name: "ಸಿಗ್ನೇಚರ್ ಫೇಶಿಯಲ್",
    description: "ಸ್ವಚ್ಛ, ಹೊಳೆಯುವ ತ್ವಚೆಗಾಗಿ ಕ್ಲಿನಿಕಲ್ ಸಸ್ಯಜನ್ಯ ಪುನರುಜ್ಜೀವನ, ಲಿಂಫಾಟಿಕ್ ಮಸಾಜ್ ಮತ್ತು ಪೆಪ್ಟೈಡ್ ಪೋಷಣೆ.",
  },
  "Atelier Nail Care": {
    name: "ಅಟೆಲಿಯರ್ ನೇಲ್ ಕೇರ್",
    description: "ನಿಖರ ಕ್ಯೂಟಿಕಲ್ ಆರೈಕೆ, ಬೆಚ್ಚಗಿನ ಖನಿಜ ನೆನೆಸುವಿಕೆ, ಸಸ್ಯಜನ್ಯ ತೈಲ ಮಸಾಜ್ ಮತ್ತು ಶಾಂಪೇನ್ ಅಥವಾ ಎಸ್ಪ್ರೆಸೊ ಜೆಲ್ ಪಾಲಿಶ್.",
  },
  "Party Makeup": {
    name: "ಪಾರ್ಟಿ ಮೇಕಪ್",
    description: "ಫೋಟೋಗಳಲ್ಲಿ ಸಹಜವಾಗಿ ಮಿಂಚುವ ಸಾಫ್ಟ್-ಎಡಿಟೋರಿಯಲ್ ಮೇಕಪ್, ಬೆಚ್ಚಗಿನ ಬ್ರಾಂಜ್ ಕಲೆ ಮತ್ತು ದೀರ್ಘಕಾಲ ಬಾಳಿಕೆ ಬರುವ ಫಿನಿಶ್.",
  },
  "Silk Gloss & Balayage Refresh": {
    name: "ಸಿಲ್ಕ್ ಗ್ಲಾಸ್ ಮತ್ತು ಬಾಲೆಯಾಜ್ ರಿಫ್ರೆಶ್",
    description: "ಕನ್ನಡಿಯಂತಹ ಹೊಳಪು ಮತ್ತು ಬಹು-ವರ್ಣದ ಬೆಚ್ಚಗಿನ ಛಾಯೆ ನೀಡುವ ಅಮೋನಿಯಾ-ಮುಕ್ತ ಡೆಮಿ-ಪರ್ಮನೆಂಟ್ ಗ್ಲಾಸ್ ಆರೈಕೆ.",
  },
  "Clinical Oxygen Derm-Glow": {
    name: "ಕ್ಲಿನಿಕಲ್ ಆಕ್ಸಿಜನ್ ಡರ್ಮ್-ಗ್ಲೋ",
    description: "ವಿಶೇಷ ಕಾರ್ಯಕ್ರಮಗಳಿಗೂ ಮುನ್ನ ಕೆಂಪಾಗುವಿಕೆಯನ್ನು ಶಮನಗೊಳಿಸಿ ಕಾಂತಿಯನ್ನು ಮರಳಿಸುವ ವೈದ್ಯಕೀಯ ದರ್ಜೆಯ ಆಕ್ಸಿಜನ್ ಮತ್ತು ಕ್ರಯೋ ಚಿಕಿತ್ಸೆ.",
  },
  "Minimalist Gel Extensions": {
    name: "ಮಿನಿಮಲಿಸ್ಟ್ ಜೆಲ್ ಎಕ್ಸ್‌ಟೆನ್ಷನ್ಸ್",
    description: "ನೈಸರ್ಗಿಕ ಅಲಬಾಸ್ಟರ್ ಅಥವಾ ಪಾರದರ್ಶಕ ಫ್ರೆಂಚ್ ಫಿನಿಶ್‌ನೊಂದಿಗೆ ಹಗುರವಾದ ಸಾಫ್ಟ್-ಜೆಲ್ ಉಗುರು ವಿನ್ಯಾಸ.",
  },
  "Editorial Bridal Consultation & Trial": {
    name: "ಎಡಿಟೋರಿಯಲ್ ಬ್ರೈಡಲ್ ಸಲಹೆ ಮತ್ತು ಟ್ರಯಲ್",
    description: "ತ್ವಚೆ ಸಿದ್ಧತೆ, ವಸ್ತ್ರ ವಿನ್ಯಾಸ ಹೊಂದಾಣಿಕೆ ಮತ್ತು ಕಸ್ಟಮ್ ಶೇಡ್ ಮ್ಯಾಪಿಂಗ್ ಒಳಗೊಂಡ ಖಾಸಗಿ 1-ಆನ್-1 ವಧುವಿನ ಶೈಲಿ ಅಧಿವೇಶನ.",
  },
  // Men's seeded services
  "Classic Haircut": {
    name: "ಕ್ಲಾಸಿಕ್ ಹೇರ್‌ಕಟ್",
    description: "ನಿಖರವಾದ ಕತ್ತಿನ ವಿವರಗಳು, ಉಲ್ಲಾಸದಾಯಕ ವಾಶ್ ಮತ್ತು ನೈಸರ್ಗಿಕ ಸ್ಟೈಲ್ ಫಿನಿಶ್‌ನೊಂದಿಗೆ ಕತ್ತರಿ ಹಾಗೂ ಕ್ಲಿಪ್ಪರ್ ಕಟಿಂಗ್.",
  },
  "Premium Haircut": {
    name: "ಪ್ರೀಮಿಯಂ ಹೇರ್‌ಕಟ್",
    description: "ನಿರ್ದೇಶಕ ಮಟ್ಟದ ಸಲಹೆ, ವಿಶೇಷ ಕತ್ತರಿ ಟೇಪರಿಂಗ್, ಬಿಸಿ-ಟವೆಲ್ ನೆತ್ತಿ ಮಸಾಜ್ ಮತ್ತು ಮ್ಯಾಟ್ ಸಸ್ಯಜನ್ಯ ಸ್ಟೈಲಿಂಗ್.",
  },
  "Hair Styling": {
    name: "ಹೇರ್ ಸ್ಟೈಲಿಂಗ್",
    description: "ದೀರ್ಘಕಾಲ ಉಳಿಯುವ ಎಡಿಟೋರಿಯಲ್ ಹೋಲ್ಡ್‌ಗಾಗಿ ಹಗುರವಾದ ಕ್ಲೇ ಅಥವಾ ಸ್ಯಾಟಿನ್ ಪೊಮೇಡ್ ಬಳಸಿ ಬ್ಲೋ-ಡ್ರೈ ಶೇಪಿಂಗ್.",
  },
  "Hair Wash & Conditioning": {
    name: "ಹೇರ್ ವಾಶ್ ಮತ್ತು ಕಂಡೀಷನಿಂಗ್",
    description: "ಶುದ್ಧೀಕರಿಸುವ ಸೀಡರ್‌ವುಡ್ ಕ್ಲೆನ್ಸ್, ತಂಪಾದ ಪುದೀನಾ ನೆತ್ತಿ ಮಸಾಜ್ ಮತ್ತು ಪ್ರೋಟೀನ್-ಸಮತೋಲಿತ ಕಂಡೀಷನಿಂಗ್.",
  },
  "Hair Spa": {
    name: "ಹೇರ್ ಸ್ಪಾ",
    description: "ನೆತ್ತಿಯ ಚೈತನ್ಯ ಮತ್ತು ಮೃದುವಾದ ಕೂದಲನ್ನು ಮರಳಿಸಲು ಸ್ಟೀಮ್ ಸಸ್ಯಜನ್ಯ ಪೋಷಣೆ ಮತ್ತು ಪ್ರೆಶರ್-ಪಾಯಿಂಟ್ ಮಸಾಜ್.",
  },
  "Hair Colouring": {
    name: "ಹೇರ್ ಕಲರಿಂಗ್",
    description: "ಸಹಜವಾಗಿ ಕಾಣುವ ಬಿಳಿ ಕೂದಲಿನ ಮರೆಮಾಚುವಿಕೆ ಅಥವಾ ಅಮೋನಿಯಾ-ಮುಕ್ತ ಎಸ್ಪ್ರೆಸೊ ಗ್ಲಾಸ್ ಬಣ್ಣ.",
  },
  "Hair Smoothening": {
    name: "ಹೇರ್ ಸ್ಮೂದನಿಂಗ್",
    description: "ನೈಸರ್ಗಿಕ ಚಲನೆಯನ್ನು ಕಾಪಾಡುತ್ತಲೇ ಒರಟು ಕೂದಲನ್ನು ಮೃದುಗೊಳಿಸಿ ಫ್ರಿಜ್ ನಿವಾರಿಸುವ ಕೆರಾಟಿನ್ ಸ್ಮೂದನಿಂಗ್.",
  },
  "Hair Treatment": {
    name: "ಹೇರ್ ಟ್ರೀಟ್‌ಮೆಂಟ್",
    description: "ಕೂದಲಿನ ದಟ್ಟಣೆ ಮತ್ತು ಬಲಕ್ಕಾಗಿ ರೂಪಿಸಲಾದ ಪೆಪ್ಟೈಡ್ ಫಾಲಿಕಲ್ ಬಲವರ್ಧನೆ ಮತ್ತು ನೆತ್ತಿಯ ಚಿಕಿತ್ಸೆ.",
  },
  "Beard Trim": {
    name: "ಗಡ್ಡ ಟ್ರಿಮ್",
    description: "ಸಮಾನ ಉದ್ದದ ಟ್ರಿಮ್ಮಿಂಗ್, ಕತ್ತಿನ ರೇಖೆಯ ಸ್ವಚ್ಛತೆ ಮತ್ತು ಪೋಷಕ ಆರ್ಗನ್-ಬರ್ಗಮಾಟ್ ಬಿಯರ್ಡ್ ಆಯಿಲ್ ಫಿನಿಶ್.",
  },
  "Beard Styling": {
    name: "ಗಡ್ಡ ಸ್ಟೈಲಿಂಗ್",
    description: "ಯೂಕಲಿಪ್ಟಸ್ ಬಿಸಿ ಟವೆಲ್ ಸುತ್ತು ಮತ್ತು ಕಂಡೀಷನಿಂಗ್ ಬಾಮ್‌ನೊಂದಿಗೆ ದವಡೆಯ ಆಕಾರವನ್ನು ಎದ್ದುಕಾಣಿಸುವ ಫೇಡ್ ಸ್ಕಲ್ಪ್ಟಿಂಗ್.",
  },
  "Beard Shaping": {
    name: "ಗಡ್ಡ ಶೇಪಿಂಗ್",
    description: "ಗಲ್ಲದ ರೇಖೆಗಳ ರೇಜರ್ ವಿವರಣೆ, ಸಮರೂಪತೆ ಮತ್ತು ತಂಪಾದ ಶ್ರೀಗಂಧದ ಪೋಸ್ಟ್-ಶೇವ್ ಮಿಸ್ಟ್.",
  },
  "Haircut + Beard Combo": {
    name: "ಹೇರ್‌ಕಟ್ + ಗಡ್ಡ ಕಾಂಬೋ",
    description: "ಬಿಸಿ-ಟವೆಲ್ ಗಡ್ಡ ವಿನ್ಯಾಸ ಮತ್ತು ಸ್ಟ್ರೈಟ್-ರೇಜರ್ ಕಾಂತಿಯೊಂದಿಗೆ ನಮ್ಮ ವಿಶೇಷ ಹೇರ್‌ಕಟ್.",
  },
  "Premium Grooming Package": {
    name: "ಪ್ರೀಮಿಯಂ ಗ್ರೂಮಿಂಗ್ ಪ್ಯಾಕೇಜ್",
    description: "ನಿಖರ ಕಟ್, ಯೂಕಲಿಪ್ಟಸ್ ಬಿಸಿ-ಟವೆಲ್ ಗಡ್ಡ ಸೇವೆ, ಕಣ್ಣಿನ ವಿಶ್ರಾಂತಿ ಮತ್ತು ಭುಜದ ಮಸಾಜ್.",
  },
  "Men's Classic Facial": {
    name: "ಪುರುಷರ ಕ್ಲಾಸಿಕ್ ಫೇಶಿಯಲ್",
    description: "ಪುರುಷರ ತ್ವಚೆಗಾಗಿ ವಿಶೇಷವಾಗಿ ರೂಪಿಸಲಾದ ಮೃದು ಎಕ್ಸ್‌ಫೋಲಿಯೇಷನ್, ಸ್ಟೀಮ್ ಮತ್ತು ನಿಯಾಸಿನಮೈಡ್ ತೇವಾಂಶ ಚಿಕಿತ್ಸೆ.",
  },
  "Deep Cleansing Facial": {
    name: "ಡೀಪ್ ಕ್ಲೆನ್ಸಿಂಗ್ ಫೇಶಿಯಲ್",
    description: "ಸಕ್ರಿಯ ಬ್ಯಾಂಬೂ ಚಾರ್ಕೋಲ್ ಡಿಟಾಕ್ಸ್ ಮಾಸ್ಕ್, ಅಲ್ಟ್ರಾಸಾನಿಕ್ ರಂಧ್ರ ಶುದ್ಧೀಕರಣ ಮತ್ತು ಅಜುಲೀನ್ ತ್ವಚೆ ರಕ್ಷಣೆ.",
  },
  "Tan Removal": {
    name: "ಟ್ಯಾನ್ ನಿವಾರಣೆ",
    description: "ಬಿಸಿಲಿನಿಂದ ಕಪ್ಪಾದ ತ್ವಚೆಯನ್ನು ಸಮನಾಗಿಸಿ ಕಾಂತಿ ನೀಡುವ ಸಸ್ಯಜನ್ಯ ಪೀಲ್ ಮತ್ತು ವಿಟಮಿನ್-ಸಿ ಚಿಕಿತ್ಸೆ.",
  },
  "Skin Rejuvenation": {
    name: "ತ್ವಚೆ ಪುನರುಜ್ಜೀವನ",
    description: "ಆಯಾಸವನ್ನು ನಿವಾರಿಸಿ ತ್ವಚೆಯನ್ನು ಬಿಗಿಗೊಳಿಸುವ ಹೈಪರ್‌ಬ್ಯಾರಿಕ್ ಆಕ್ಸಿಜನ್ ಮಿಸ್ಟ್ ಮತ್ತು ಕ್ರಯೋ-ಲಿಂಫಾಟಿಕ್ ಮಸಾಜ್.",
  },
  "Executive Grooming Package": {
    name: "ಎಕ್ಸಿಕ್ಯುಟಿವ್ ಗ್ರೂಮಿಂಗ್ ಪ್ಯಾಕೇಜ್",
    description: "ಬೋರ್ಡ್‌ರೂಮ್ ಮತ್ತು ಪ್ರಯಾಣದ ಸಿದ್ಧತೆಗಾಗಿ ಪ್ರೀಮಿಯಂ ಹೇರ್‌ಕಟ್, ಗಡ್ಡ ಸ್ಟೈಲಿಂಗ್ ಮತ್ತು ಎಕ್ಸ್‌ಪ್ರೆಸ್ ಚಾರ್ಕೋಲ್ ಡಿಟಾಕ್ಸ್ ಫೇಶಿಯಲ್.",
  },
  "Complete Makeover Package": {
    name: "ಸಂಪೂರ್ಣ ಮೇಕ್‌ಓವರ್ ಪ್ಯಾಕೇಜ್",
    description: "ಖಾಸಗಿ ಸೂಟ್ ಒಳಗೆ ಪೂರ್ಣ ಹೇರ್‌ಕಟ್, ಹೇರ್ ಸ್ಪಾ, ಗಡ್ಡ ವಿನ್ಯಾಸ ಮತ್ತು ತ್ವಚೆ ಪುನರುಜ್ಜೀವನ ಸೆಷನ್.",
  },
  "Hair & Beard Luxury Package": {
    name: "ಹೇರ್ ಮತ್ತು ಗಡ್ಡ ಐಷಾರಾಮಿ ಪ್ಯಾಕೇಜ್",
    description: "ನಿಖರ ಹೇರ್‌ಕಟ್, ನೈಸರ್ಗಿಕ ಗ್ರೇ-ಬ್ಲೆಂಡಿಂಗ್ ಗ್ಲಾಸ್ ಅಥವಾ ಹೇರ್ ಸ್ಪಾ ಮತ್ತು ಸೀಡರ್‌ವುಡ್ ಗಡ್ಡ ಆರೈಕೆ.",
  },
};

export const STAFF_KN: Record<
  string,
  { name: string; firstName: string; specialty: string; bio: string }
> = {
  "Ananya Kapoor": {
    name: "ಅನನ್ಯಾ ಕಪೂರ್",
    firstName: "ಅನನ್ಯಾ",
    specialty: "ಕ್ರಿಯೇಟಿವ್ ಹೇರ್ ನಿರ್ದೇಶಕಿ ಮತ್ತು ಡೈಮೆನ್ಷನಲ್ ಕಲರ್ ತಜ್ಞೆ",
    bio: "ಮುಂಬೈ ಮತ್ತು ಮಿಲನ್‌ನಲ್ಲಿ 12 ವರ್ಷಗಳಿಂದ ಸಹಜ ಶೈಲಿಯ ಕಟಿಂಗ್ ಮತ್ತು ಹೊಳೆಯುವ ಬಣ್ಣದ ವಿನ್ಯಾಸದಲ್ಲಿ ಪರಿಣತಿ ಪಡೆದಿದ್ದಾರೆ.",
  },
  "Meera Deshmukh": {
    name: "ಮೀರಾ ದೇಶಮುಖ್",
    firstName: "ಮೀರಾ",
    specialty: "ಸಮಗ್ರ ಸೌಂದರ್ಯ ತಜ್ಞೆ ಮತ್ತು ನೇಲ್ ಅಟೆಲಿಯರ್ ಮುಖ್ಯಸ್ಥೆ",
    bio: "ತ್ವಚೆ ರಕ್ಷಣೆ, ಮುಖದ ಮಸಾಜ್ ಮತ್ತು ಸ್ವಚ್ಛ ಉಗುರು ಕಲೆಯಲ್ಲಿ ಪ್ರಮಾಣೀಕೃತ ಕ್ಲಿನಿಕಲ್ ತ್ವಚಾ ಚಿಕಿತ್ಸಕಿ.",
  },
  "Kabir Khanna": {
    name: "ಕಬೀರ್ ಖನ್ನಾ",
    firstName: "ಕಬೀರ್",
    specialty: "ಎಡಿಟೋರಿಯಲ್ ಮೇಕಪ್ ಮತ್ತು ರೆಡ್-ಕಾರ್ಪೆಟ್ ಹೇರ್ ಕಲಾವಿದ",
    bio: "ತ್ವಚೆ-ಸ್ನೇಹಿ ಸಾಫ್ಟ್-ಗ್ಲಾಮ್ ಮೇಕಪ್ ಮತ್ತು ಸಹಜವಾಗಿ ಚಲಿಸುವ ಹಗುರ ಎಡಿಟೋರಿಯಲ್ ಬ್ಲೋಔಟ್‌ಗಳಿಗೆ ಹೆಸರುವಾಸಿ.",
  },
  "Rohan Rathore": {
    name: "ರೋಹನ್ ರಾಠೋಡ್",
    firstName: "ರೋಹನ್",
    specialty: "ಮಾಸ್ಟರ್ ಬಾರ್ಬರ್ ಮತ್ತು ಪುರುಷರ ಕೇಶ ವಿನ್ಯಾಸ ನಿರ್ದೇಶಕ",
    bio: "ಲಂಡನ್ ಮತ್ತು ಮುಂಬೈನಲ್ಲಿ 10 ವರ್ಷಗಳಿಂದ ನಿಖರ ಟೇಪರ್‌ಗಳು, ಕತ್ತರಿ ಕಟ್‌ಗಳು ಮತ್ತು ಗಡ್ಡದ ವಿನ್ಯಾಸದಲ್ಲಿ ಅನುಭವಿ.",
  },
  "Vikramaditya Sen": {
    name: "ವಿಕ್ರಮಾದಿತ್ಯ ಸೇನ್",
    firstName: "ವಿಕ್ರಮಾದಿತ್ಯ",
    specialty: "ಪುರುಷರ ಗ್ರೂಮಿಂಗ್ ಮತ್ತು ತ್ವಚೆ ತಜ್ಞ",
    bio: "ಪುರುಷರ ತ್ವಚೆ ಆರೈಕೆ, ಚಾರ್ಕೋಲ್ ಆಕ್ಸಿಜನ್ ಫೇಶಿಯಲ್ ಮತ್ತು ಬಿಸಿ-ಟವೆಲ್ ರೇಜರ್ ಸೇವೆಗಳಲ್ಲಿ ಪ್ರಮಾಣೀಕೃತ ತಜ್ಞರು.",
  },
};

export const REVIEW_COMMENTS_KN: Record<string, string> = {
  "Ananya truly listened during my consultation. The silk blowout lasted four days and felt lightweight, effortless, and unmistakably me.":
    "ನನ್ನ ಸಲಹೆಯ ಸಮಯದಲ್ಲಿ ಅನನ್ಯಾ ನನ್ನ ಮಾತನ್ನು ತಾಳ್ಮೆಯಿಂದ ಕೇಳಿದರು. ಸಿಲ್ಕ್ ಬ್ಲೋಔಟ್ ನಾಲ್ಕು ದಿನಗಳವರೆಗೆ ಬಾಳಿಕೆ ಬಂತು, ಹಗುರವಾಗಿ ಮತ್ತು ನನ್ನದೇ ಶೈಲಿಯಂತೆ ಭಾಸವಾಯಿತು.",
  "The quietest, most restorative facial suite in the city. Meera calmed my redness in a single session without harsh actives.":
    "ನಗರದಲ್ಲೇ ಅತ್ಯಂತ ಶಾಂತ ಮತ್ತು ಪುನರುಜ್ಜೀವನಗೊಳಿಸುವ ಫೇಶಿಯಲ್ ಸೂಟ್. ಕಠಿಣ ರಾಸಾಯನಿಕಗಳಿಲ್ಲದೆ ಒಂದೇ ಸೆಷನ್‌ನಲ್ಲಿ ಮೀರಾ ನನ್ನ ತ್ವಚೆಯ ಕೆಂಪಾಗುವಿಕೆಯನ್ನು ಶಮನಗೊಳಿಸಿದರು.",
  "Kabir perfected my gala look—luminous skin, zero heaviness, and warm champagne tones that held all night.":
    "ಕಬೀರ್ ನನ್ನ ಗಾಲಾ ಲುಕ್ ಅನ್ನು ಅತ್ಯುತ್ತಮವಾಗಿ ರೂಪಿಸಿದರು—ಹೊಳೆಯುವ ತ್ವಚೆ, ಭಾರವಿಲ್ಲದ ಅನುಭವ ಮತ್ತು ಇಡೀ ರಾತ್ರಿ ಉಳಿದ ಬೆಚ್ಚಗಿನ ಶಾಂಪೇನ್ ಛಾಯೆ.",
};

export const CUSTOMER_NAMES_KN: Record<string, string> = {
  "Riya Sen": "ರಿಯಾ ಸೇನ್",
  "Devika Rao": "ದೇವಿಕಾ ರಾವ್",
  "Nisha Verma": "ನಿಶಾ ವರ್ಮಾ",
  "Aarav Malhotra": "ಆರವ್ ಮಲ್ಹೋತ್ರಾ",
};

export const QUIZ_OPTION_KN: Record<string, string> = {
  "Straight & Fine": "ನೇರ ಮತ್ತು ಮೃದು",
  "Wavy, Medium Density": "ಅಲೆಅಲೆಯಾದ, ಮಧ್ಯಮ ದಟ್ಟಣೆ",
  "Thick / Coarse Waves": "ದಪ್ಪ / ಒರಟು ಅಲೆಗಳು",
  "Curly & Textured": "ಗುಂಗುರು ಮತ್ತು ವಿನ್ಯಾಸದ ಕೂದಲು",
  "Color-Treated / Sensitized": "ಬಣ್ಣ ಹಚ್ಚಿದ / ಸೂಕ್ಷ್ಮ ಕೂದಲು",
  "Normal & Balanced": "ಸಾಮಾನ್ಯ ಮತ್ತು ಸಮತೋಲಿತ",
  "Dry / Dehydrated": "ಒಣ / ತೇವಾಂಶ ರಹಿತ",
  "Combination & Sensitive": "ಮಿಶ್ರ ಮತ್ತು ಸೂಕ್ಷ್ಮ",
  "Oily / Blemish-Prone": "ಎಣ್ಣೆಯುಕ್ತ / ಮೊಡವೆ ಪ್ರವೃತ್ತಿ",
  "Mature / Seeking Firmness": "ಪ್ರಬುದ್ಧ / ಬಿಗಿತ ಬಯಸುವ ತ್ವಚೆ",
  "Effortless Gloss & Soft Layers": "ಸಹಜ ಹೊಳಪು ಮತ್ತು ಮೃದು ಲೇಯರ್ಸ್",
  "Glass-Skin Botanical Radiance": "ಗಾಜಿನಂತಹ ಸಸ್ಯಜನ್ಯ ಕಾಂತಿ",
  "Luminous Bridal / Evening Soft Glam": "ಹೊಳೆಯುವ ವಧುವಿನ / ಸಂಜೆಯ ಸಾಫ್ಟ್ ಗ್ಲಾಮ್",
  "Clean Minimalist Nails & Care": "ಸ್ವಚ್ಛ ಮಿನಿಮಲಿಸ್ಟ್ ಉಗುರು ಆರೈಕೆ",
  "Frizz Control": "ಫ್ರಿಜ್ ನಿಯಂತ್ರಣ",
  Dullness: "ಮಂದತೆ",
  "Volume & Lift": "ದಟ್ಟಣೆ ಮತ್ತು ಉಬ್ಬು",
  Dehydration: "ತೇವಾಂಶ ಕೊರತೆ",
  "Redness / Sensitivity": "ಕೆಂಪಾಗುವಿಕೆ / ಸೂಕ್ಷ್ಮತೆ",
  "Long-Wear Event Finish": "ದೀರ್ಘಕಾಲ ಬಾಳುವ ಕಾರ್ಯಕ್ರಮದ ಫಿನಿಶ್",
};

export function translateCategory(category: string, lang: Language): string {
  if (lang === "en") return category;
  return CATEGORY_KN[category] ?? category;
}

export function translateServiceName(name: string, lang: Language): string {
  if (lang === "en") return name;
  return SERVICE_KN[name]?.name ?? name;
}

export function translateServiceDescription(name: string, description: string, lang: Language): string {
  if (lang === "en") return description;
  return SERVICE_KN[name]?.description ?? description;
}

export function translateStaffMember(
  name: string,
  specialty: string,
  bio: string,
  lang: Language
): { name: string; firstName: string; specialty: string; bio: string } {
  const firstName = name.split(" ")[0] || name;
  if (lang === "en") {
    return { name, firstName, specialty, bio };
  }
  return (
    STAFF_KN[name] ?? {
      name,
      firstName,
      specialty,
      bio,
    }
  );
}

export function translateReview(
  comment: string,
  customerName: string,
  lang: Language
): { comment: string; customerName: string } {
  if (lang === "en") {
    return { comment, customerName };
  }
  return {
    comment: REVIEW_COMMENTS_KN[comment] ?? comment,
    customerName: CUSTOMER_NAMES_KN[customerName] ?? customerName,
  };
}

export function translateQuizOption(option: string, lang: Language): string {
  if (lang === "en") return option;
  return QUIZ_OPTION_KN[option] ?? option;
}
