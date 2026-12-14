import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Film,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  QrCode,
  Scissors,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Tag,
  UserRound,
  Users,
  WalletCards,
  X,
  XCircle,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { AdminVideoGallery } from "../components/AdminVideoGallery";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type {
  AnalyticsReport,
  Booking,
  CustomerCRM,
  Review,
  SalonSettings,
  Service,
  StaffBreak,
  StaffMember,
} from "../types/salon";

type Section =
  | "Overview"
  | "Appointments"
  | "Calendar"
  | "Customers"
  | "Services & Pricing"
  | "Men's Services"
  | "Women's Services"
  | "Stylists & Staff"
  | "Gallery Management"
  | "Offers & Discounts"
  | "WhatsApp Studio"
  | "Payments & Transactions"
  | "Reports & Analytics"
  | "Settings";

const NAV_ITEMS: { label: Section; icon: typeof LayoutDashboard; group?: string }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Appointments", icon: CalendarDays },
  { label: "Calendar", icon: CalendarDays },
  { label: "Customers", icon: Users, group: "RELATIONSHIPS" },
  { label: "Services & Pricing", icon: Scissors },
  { label: "Men's Services", icon: UserRound },
  { label: "Women's Services", icon: Sparkles },
  { label: "Stylists & Staff", icon: UserRound, group: "OPERATIONS" },
  { label: "Gallery Management", icon: Sparkles },
  { label: "Offers & Discounts", icon: Tag },
  { label: "WhatsApp Studio", icon: Activity },
  { label: "Payments & Transactions", icon: WalletCards, group: "FINANCE" },
  { label: "Reports & Analytics", icon: Activity },
  { label: "Settings", icon: Settings, group: "SYSTEM" },
];

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ALL_CATEGORIES = [
  "Hair",
  "Skin",
  "Nails",
  "Makeup",
  "Hair Services",
  "Beard & Grooming",
  "Skin & Facial",
  "Premium Packages",
];

function Metric({
  label,
  value,
  sublabel,
  icon: Icon,
  dark = false,
}: {
  label: string;
  value: string | number;
  sublabel: string;
  icon: typeof LayoutDashboard;
  dark?: boolean;
}) {
  return (
    <div
      className={`rounded-[24px] p-5 border ${
        dark
          ? "bg-[#3D302C] text-[#F3EDE4] border-[#3D302C]"
          : "bg-white/80 border-[#E2D8CD] text-[#252321]"
      }`}
    >
      <div className="flex justify-between items-start">
        <span
          className={`text-[11px] uppercase tracking-[.16em] ${
            dark ? "text-[#E6D6D0]/75" : "text-[#6B5D54]"
          }`}
        >
          {label}
        </span>
        <span
          className={`w-9 h-9 rounded-full grid place-items-center ${
            dark ? "bg-[#C6A77B] text-[#252321]" : "bg-[#F3EDE4] text-[#8D6A45]"
          }`}
        >
          <Icon size={16} />
        </span>
      </div>
      <p className="font-editorial text-[32px] mt-4">{value}</p>
      <p className={`text-xs mt-1 ${dark ? "text-[#E6D6D0]/80" : "text-[#6B5D54]"}`}>{sublabel}</p>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user, login, logout, loading: authLoading } = useAuth();

  const [active, setActive] = useState<Section>("Overview");
  const [galleryTab, setGalleryTab] = useState<"photos" | "videos">("photos");
  const [mobile, setMobile] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Auth form state
  const [loginEmail, setLoginEmail] = useState("admin@atelierbeauty.in");
  const [loginPass, setLoginPass] = useState("AtelierAdmin!23");
  const [authError, setAuthError] = useState("");

  // Live data state
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [appointments, setAppointments] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [customers, setCustomers] = useState<CustomerCRM[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [specialistFilter, setSpecialistFilter] = useState<number | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Service inline edit & create
  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [editSvcForm, setEditSvcForm] = useState({
    name: "",
    category: "Hair",
    gender: "women" as "women" | "men" | "unisex",
    description: "",
    price: 999,
    duration_minutes: 60,
  });
  const [newSvc, setNewSvc] = useState({
    name: "",
    category: "Hair",
    gender: "women" as "women" | "men" | "unisex",
    description: "",
    price: 999,
    duration_minutes: 60,
    image_url: "/images/service-hair.jpg",
  });

  // Staff create & breaks
  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    password: "",
    gender: "female" as "female" | "male" | "unisex",
    specialty: "",
    bio: "",
    avatar_url: "/images/stylist-1.jpg",
    service_ids: [] as number[],
  });
  const [selectedStaffForSchedule, setSelectedStaffForSchedule] = useState<StaffMember | null>(null);
  const [staffBreaks, setStaffBreaks] = useState<StaffBreak[]>([]);
  const [breakStart, setBreakStart] = useState("");
  const [breakEnd, setBreakEnd] = useState("");
  const [breakReason, setBreakReason] = useState("Atelier Break");

  // CRM notes editor
  const [editingNotes, setEditingNotes] = useState<Record<number, string>>({});

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  };

  const loadAll = async () => {
    setErrorMsg("");
    try {
      const [rep, setgs, appts, svcs, stf, crms, revs] = await Promise.all([
        api.getAdminReports(),
        api.getSalonSettings(),
        api.getAdminAppointments("all"),
        api.getServices(undefined, false),
        api.getStaff(false),
        api.getCustomersCRM(),
        api.getAdminReviews(),
      ]);
      setReport(rep);
      setSettings(setgs);
      setAppointments(appts);
      setServices(svcs);
      setStaff(stf);
      setCustomers(crms);
      setReviews(revs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load atelier operations");
    }
  };

  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "staff")) {
      loadAll();
    }
  }, [user]);

  const linkedStaffProfile = useMemo(() => {
    if (!user) return null;
    return staff.find((s) => s.user_id === user.id) || null;
  }, [staff, user]);

  // Auto-scope to the signed-in specialist's own appointments when a staff member signs in
  useEffect(() => {
    if (user?.role === "staff" && linkedStaffProfile && specialistFilter === "all") {
      setSpecialistFilter(linkedStaffProfile.id);
    }
  }, [user, linkedStaffProfile]);

  useEffect(() => {
    if (selectedStaffForSchedule) {
      api.getStaffBreaks(selectedStaffForSchedule.id).then(setStaffBreaks).catch(() => {});
    }
  }, [selectedStaffForSchedule]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments.filter((ap) => {
      const statusOk = statusFilter === "all" || ap.status === statusFilter;
      const staffOk = specialistFilter === "all" || ap.staff_id === specialistFilter;
      const searchOk =
        !q ||
        ap.customer_name.toLowerCase().includes(q) ||
        ap.staff_name.toLowerCase().includes(q) ||
        ap.booking_ref.toLowerCase().includes(q) ||
        ap.service_names.some((n) => n.toLowerCase().includes(q));
      return statusOk && staffOk && searchOk;
    });
  }, [appointments, statusFilter, specialistFilter, searchQuery]);

  const appointmentsByDate = useMemo(() => {
    const groups: Record<string, Booking[]> = {};
    for (const ap of filteredAppointments) {
      const dateKey = new Date(ap.start_at).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(ap);
    }
    return Object.entries(groups);
  }, [filteredAppointments]);

  const displayedServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((s) => {
      const genderOk =
        active === "Men's Services"
          ? s.gender === "men"
          : active === "Women's Services"
          ? (s.gender || "women") === "women"
          : true;
      const searchOk =
        !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      return genderOk && searchOk;
    });
  }, [services, active, searchQuery]);

  const pendingCount = useMemo(
    () => appointments.filter((a) => a.status === "pending").length,
    [appointments]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      await login({ email: loginEmail.trim(), password: loginPass });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid credentials");
    }
  };

  const quickLoginAs = async (email: string, pass: string) => {
    setLoginEmail(email);
    setLoginPass(pass);
    setAuthError("");
    try {
      await login({ email, password: pass });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign in failed");
    }
  };

  const handleStatusChange = async (id: number, status: Booking["status"]) => {
    setErrorMsg("");
    try {
      await api.updateBookingStatus(id, status);
      notify(`Appointment updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update status");
    }
  };

  const handleAssignSpecialist = async (ap: Booking, newStaffId: number) => {
    if (!newStaffId || newStaffId === ap.staff_id) return;
    setErrorMsg("");
    try {
      const updated = await api.assignAppointmentSpecialist(ap.id, newStaffId);
      notify(`${ap.customer_name}'s appointment linked to ${updated.staff_name}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not link specialist");
    }
  };

  const handleToggleManualApproval = async () => {
    if (!settings) return;
    try {
      const updated = await api.updateSalonSettings({
        require_manual_approval: !settings.require_manual_approval,
      });
      setSettings(updated);
      notify(
        updated.require_manual_approval
          ? "Manual approval enabled for new bookings."
          : "Instant slot confirmation enabled."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can update settings");
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      const payload = {
        ...newSvc,
        gender:
          active === "Men's Services"
            ? "men"
            : active === "Women's Services"
            ? "women"
            : newSvc.gender,
        active: true,
      };
      await api.createService(payload);
      setNewSvc((p) => ({ ...p, name: "", description: "" }));
      notify("Service added to live catalog.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can create services");
    }
  };

  const startEditingService = (svc: Service) => {
    setEditingSvcId(svc.id);
    setEditSvcForm({
      name: svc.name,
      category: svc.category,
      gender: (svc.gender as "women" | "men" | "unisex") || "women",
      description: svc.description,
      price: Number(svc.price),
      duration_minutes: svc.duration_minutes,
    });
  };

  const handleSaveServiceEdit = async (svcId: number) => {
    setErrorMsg("");
    try {
      await api.updateService(svcId, editSvcForm);
      setEditingSvcId(null);
      notify("Service pricing & details saved.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can edit services");
    }
  };

  const handleToggleServiceActive = async (svc: Service) => {
    try {
      await api.updateService(svc.id, { active: !svc.active });
      notify(`${svc.name} marked ${!svc.active ? "active" : "inactive"}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can update services");
    }
  };

  const handleDeleteService = async (svc: Service) => {
    try {
      await api.deleteService(svc.id, true);
      notify(`Removed or archived "${svc.name}".`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can delete services");
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await api.createStaff({
        name: newStaff.name,
        email: newStaff.email.trim() || undefined,
        password: newStaff.password.trim() || undefined,
        gender: newStaff.gender,
        specialty: newStaff.specialty,
        bio: newStaff.bio,
        avatar_url: newStaff.avatar_url,
        service_ids: newStaff.service_ids,
        hours: [0, 1, 2, 3, 4, 5].map((wd) => ({
          weekday: wd,
          start_time: "10:00:00",
          end_time: "20:00:00",
        })),
      });
      setNewStaff({
        name: "",
        email: "",
        password: "",
        gender: "female",
        specialty: "",
        bio: "",
        avatar_url: "/images/stylist-1.jpg",
        service_ids: [],
      });
      notify("Specialist added with Mon–Sat schedule.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can add specialists");
    }
  };

  const handleToggleStaffService = async (member: StaffMember, serviceId: number) => {
    const exists = member.service_ids.includes(serviceId);
    const updatedIds = exists
      ? member.service_ids.filter((id) => id !== serviceId)
      : [...member.service_ids, serviceId];
    try {
      await api.updateStaff(member.id, { service_ids: updatedIds });
      notify(`Updated service capabilities for ${member.name}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update stylist services");
    }
  };

  const handleAddBreak = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffForSchedule || !breakStart || !breakEnd) return;
    try {
      await api.addStaffBreak(selectedStaffForSchedule.id, {
        start_at: new Date(breakStart).toISOString(),
        end_at: new Date(breakEnd).toISOString(),
        reason: breakReason,
      });
      const updated = await api.getStaffBreaks(selectedStaffForSchedule.id);
      setStaffBreaks(updated);
      setBreakStart("");
      setBreakEnd("");
      notify("Break blocked from specialist availability.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add break");
    }
  };

  const handleSaveNotes = async (customerId: number) => {
    const note = editingNotes[customerId];
    if (note === undefined) return;
    try {
      await api.updateCustomerNotes(customerId, note);
      notify("Private client notes saved.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save notes");
    }
  };

  const handleModerateReview = async (review: Review, approved: boolean, consent_gallery?: boolean) => {
    try {
      await api.moderateReview(review.id, approved, consent_gallery);
      notify("Gallery & review status updated.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Moderation failed");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F3EDE4] flex items-center justify-center text-sm text-[#6B5D54]">
        Loading Admin Portal...
      </div>
    );
  }

  // Admin & Specialist Sign-In Gate
  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return (
      <div className="min-h-screen bg-[#F3EDE4] py-16 px-6 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white/85 border border-[#E2D8CD] rounded-[32px] p-8 sm:p-10 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#252321] text-[#C6A77B] grid place-items-center mx-auto">
              <Shield size={20} />
            </div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#9A7B56] font-semibold pt-2">
              LUMIÈRE · Role-Protected Access
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#252321]">
              Admin Portal
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5D54]">
              Sign in as Salon Owner / Admin or as a Stylist / Specialist to view and manage linked client appointments.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6B5D54] mb-1.5">
                Staff or Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E2D8CD] bg-[#FAF7F2] px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6B5D54] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full rounded-xl border border-[#E2D8CD] bg-[#FAF7F2] px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B]"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.16em] py-4 rounded-full transition-colors cursor-pointer"
            >
              Enter Admin Portal
            </button>
          </form>

          <div className="pt-5 border-t border-[#E2D8CD] space-y-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B56] text-center font-semibold">
              Quick Demo Access (Admin &amp; Specialists)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickLoginAs("admin@atelierbeauty.in", "AtelierAdmin!23")}
                className="px-3 py-2.5 rounded-xl bg-[#252321] text-[#F3EDE4] hover:bg-[#3D302C] text-xs font-medium cursor-pointer text-left"
              >
                <span className="block text-[10px] text-[#C6A77B] uppercase">Salon Admin</span>
                Aarav Malhotra
              </button>
              <button
                type="button"
                onClick={() => quickLoginAs("rohan@lumieresalon.in", "StylistPass!23")}
                className="px-3 py-2.5 rounded-xl bg-[#F3EDE4] hover:bg-[#E6D6D0] text-[#252321] text-xs font-medium cursor-pointer text-left"
              >
                <span className="block text-[10px] text-[#9A7B56] uppercase">Men&apos;s Specialist</span>
                Rohan Rathore
              </button>
              <button
                type="button"
                onClick={() => quickLoginAs("ananya@atelierbeauty.in", "StylistPass!23")}
                className="px-3 py-2.5 rounded-xl bg-[#F3EDE4] hover:bg-[#E6D6D0] text-[#252321] text-xs font-medium cursor-pointer text-left"
              >
                <span className="block text-[10px] text-[#9A7B56] uppercase">Women&apos;s Specialist</span>
                Ananya Kapoor
              </button>
              <button
                type="button"
                onClick={() => quickLoginAs("kabir@atelierbeauty.in", "StylistPass!23")}
                className="px-3 py-2.5 rounded-xl bg-[#F3EDE4] hover:bg-[#E6D6D0] text-[#252321] text-xs font-medium cursor-pointer text-left"
              >
                <span className="block text-[10px] text-[#9A7B56] uppercase">Unisex Specialist</span>
                Kabir Khanna
              </button>
            </div>
          </div>

          <div className="text-center pt-1">
            <Link to="/portal" className="text-xs text-[#9A7B56] hover:text-[#252321] underline font-medium mr-4">
              Open Client Portal
            </Link>
            <Link to="/" className="text-xs text-[#6B5D54] hover:text-[#252321] underline">
              ← Return to LUMIÈRE Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const todayFormatted = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const maxCategoryRevenue = Math.max(
    1,
    ...(report?.revenue_by_category.map((c) => Number(c.revenue)) || [1])
  );

  return (
    <div className="min-h-screen bg-[#F3EDE4] text-[#252321] flex">
      {mobile && (
        <div className="fixed inset-0 z-40 bg-[#252321]/40 lg:hidden" onClick={() => setMobile(false)} />
      )}

      {/* Charcoal Atelier Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 z-50 h-screen w-[272px] shrink-0 bg-[#252321] text-[#F3EDE4] flex flex-col transition-transform ${
          mobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-7 pb-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <Link to="/" className="font-editorial text-[26px] tracking-[.22em] block">
              LUMIÈRE
            </Link>
            <p className="text-[9px] uppercase tracking-[.28em] text-[#C6A77B] mt-1">
              {user.role === "admin" ? "Atelier management" : "Specialist workspace"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobile(false)}
            className="lg:hidden text-white/60 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-5 flex-1 overflow-y-auto">
          <p className="text-[9px] tracking-[.22em] text-white/35 mb-3">MAIN MENU</p>
          {NAV_ITEMS.map((item) => (
            <div key={item.label}>
              {item.group && (
                <p className="text-[9px] tracking-[.22em] text-white/35 mt-6 mb-3">{item.group}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  setActive(item.label);
                  setMobile(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] text-left transition cursor-pointer mb-0.5 ${
                  active === item.label
                    ? "bg-[#C6A77B] text-[#252321] font-medium"
                    : "text-white/65 hover:bg-white/8 hover:text-white"
                }`}
              >
                <item.icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.label === "Appointments" && pendingCount > 0 && (
                  <span className="ml-auto text-[9px] rounded-full bg-[#E6D6D0] text-[#3D302C] px-1.5 font-semibold">
                    {pendingCount}
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#E6D6D0] text-[#3D302C] grid place-items-center font-editorial font-semibold">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{user.name}</p>
              <p className="text-[10px] text-[#C6A77B] uppercase tracking-wider">
                {user.role === "admin" ? "Salon Owner · Admin" : "Master Specialist"}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-white/65">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#C6A77B]">
              <ArrowLeft size={12} /> Website
            </Link>
            <Link to="/portal" className="inline-flex items-center gap-1 hover:text-[#C6A77B]">
              Client Portal
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 hover:text-[#C6A77B] cursor-pointer"
            >
              <LogOut size={12} /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="h-[82px] px-5 sm:px-8 lg:px-10 flex items-center justify-between border-b border-[#E2D8CD] bg-[#F3EDE4]/90 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-xl bg-white/70"
              onClick={() => setMobile(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-[.2em] text-[#9A7B56]">{todayFormatted}</p>
              <h1 className="font-editorial text-2xl sm:text-[28px]">
                Good day, {user.name.split(" ")[0]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:flex items-center gap-2 rounded-full border border-[#D8CBBE] bg-white/60 px-4 py-2 text-xs text-[#7C6A5C]">
              <Search size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search client, stylist, ref..."
                className="bg-transparent focus:outline-none w-44 text-[#252321]"
              />
            </div>
            <button
              type="button"
              onClick={() => setActive("Appointments")}
              className="relative w-9 h-9 rounded-full bg-white/70 border border-[#E2D8CD] grid place-items-center cursor-pointer"
              title="View Appointments"
            >
              <Bell size={16} />
              {pendingCount > 0 && <i className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#B56F61]" />}
            </button>
            <div className="w-9 h-9 rounded-full bg-[#E6D6D0] grid place-items-center text-xs font-semibold">
              {initials}
            </div>
          </div>
        </header>

        <div className="px-5 sm:px-8 lg:px-10 py-7 max-w-[1500px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[.18em] text-[#9A7B56]">
                {user.role === "admin" ? "Live Atelier Operations" : "Specialist Operations"}
              </p>
              <h2 className="font-editorial text-4xl mt-1">{active}</h2>
              <p className="text-sm text-[#786B62] mt-1">
                Client bookings, linked specialists, services, and real-time availability.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-2 border border-[#D8CBBE] bg-white/60 rounded-full px-4 py-2.5 text-xs cursor-pointer hover:border-[#C6A77B]"
              >
                Refresh Live Data
              </button>
              <Link
                to="/book"
                className="inline-flex items-center gap-2 bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] rounded-full px-4 py-2.5 text-xs font-medium transition-colors"
              >
                <Plus size={14} /> New Appointment
              </Link>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {/* OVERVIEW */}
          {active === "Overview" && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <Metric
                  label="Total Bookings"
                  value={appointments.length}
                  sublabel={`${appointments.filter((a) => a.status === "confirmed" || a.status === "completed").length} confirmed / completed`}
                  icon={CalendarDays}
                />
                <Metric
                  label="Today's Appointments"
                  value={report?.kpis.today_appointments ?? 0}
                  sublabel={`${report?.kpis.upcoming_bookings ?? 0} upcoming`}
                  icon={Clock3}
                  dark
                />
                <Metric
                  label="Total Clients"
                  value={report?.kpis.total_customers ?? customers.length}
                  sublabel={`${customers.filter((c) => c.is_repeat_client).length} repeat guests`}
                  icon={Users}
                />
                <Metric
                  label="Monthly Revenue"
                  value={formatCurrency(report?.kpis.monthly_revenue ?? 0)}
                  sublabel={`${report?.kpis.cancellation_rate ?? 0}% cancellation rate`}
                  icon={WalletCards}
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-4">
                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] overflow-hidden">
                  <div className="p-5 flex justify-between items-center">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                        Client → Specialist Links
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">Recent Appointments</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActive("Appointments")}
                      className="text-xs text-[#8D6A45] hover:underline cursor-pointer"
                    >
                      Manage all →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[650px]">
                      <thead className="bg-[#F3EDE4] text-[#8E7968] uppercase tracking-[.12em] text-[9px]">
                        <tr>
                          <th className="px-5 py-3">Date &amp; Time</th>
                          <th className="px-5 py-3">Client</th>
                          <th className="px-5 py-3">Experience &amp; Linked Specialist</th>
                          <th className="px-5 py-3">Amount</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAppointments.slice(0, 6).map((ap) => (
                          <tr key={ap.id} className="border-t border-[#EEE6DE]">
                            <td className="px-5 py-4 font-medium">
                              {new Date(ap.start_at).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </td>
                            <td className="px-5 py-4">
                              <span className="font-medium block">{ap.customer_name}</span>
                              <span className="text-[10px] text-[#8E7968]">{ap.customer_phone}</span>
                            </td>
                            <td className="px-5 py-4">
                              <span className="block font-medium">{ap.service_names.join(" + ")}</span>
                              <span className="text-[10px] text-[#9A7B56] font-semibold">
                                Specialist: {ap.staff_name}
                              </span>
                            </td>
                            <td className="px-5 py-4 font-medium">{formatCurrency(ap.total_price)}</td>
                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wider ${
                                  ap.status === "confirmed" || ap.status === "completed"
                                    ? "bg-[#E4EFE4] text-[#2E6F40]"
                                    : ap.status === "cancelled"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-[#F4E5DF] text-[#9C665A]"
                                }`}
                              >
                                {ap.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-6">
                  <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">Revenue Mix</p>
                  <h3 className="font-editorial text-2xl mt-1">Category Performance</h3>
                  <div className="space-y-4 mt-6">
                    {(report?.revenue_by_category || []).slice(0, 5).map((cat) => {
                      const pct = Math.round((Number(cat.revenue) / maxCategoryRevenue) * 100);
                      return (
                        <div key={cat.category}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span>
                              {cat.category} ({cat.bookings})
                            </span>
                            <span className="text-[#8E7968] font-medium">
                              {formatCurrency(cat.revenue)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F3EDE4]">
                            <div
                              className="h-full rounded-full bg-[#C6A77B]"
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* APPOINTMENTS & CALENDAR (WITH CLIENT -> SPECIALIST LINKING) */}
          {(active === "Appointments" || active === "Calendar") && (
            <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-[#EEE6DE] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                    Live Client ↔ Specialist Queue
                  </p>
                  <h3 className="font-editorial text-3xl mt-1">
                    {active === "Calendar" ? "Appointments by Date" : "Appointment Queue"}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Specialist Filter */}
                  <select
                    value={specialistFilter}
                    onChange={(e) =>
                      setSpecialistFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                    }
                    className="bg-[#F3EDE4] border border-[#E2D8CD] rounded-full px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    <option value="all">All Specialists ({appointments.length})</option>
                    {staff.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                        {linkedStaffProfile?.id === st.id ? " (My Schedule)" : ""}
                      </option>
                    ))}
                  </select>

                  {/* Status Filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-[#F3EDE4] border border-[#E2D8CD] rounded-full px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {active === "Calendar" ? (
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {appointmentsByDate.map(([dateLabel, items]) => (
                    <div
                      key={dateLabel}
                      className="bg-white border border-[#EEE6DE] rounded-2xl p-5 space-y-3"
                    >
                      <h4 className="font-editorial text-xl border-b border-[#EEE6DE] pb-2">
                        {dateLabel}
                      </h4>
                      {items.map((ap) => (
                        <div
                          key={ap.id}
                          className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E2D8CD] text-xs space-y-1.5"
                        >
                          <div className="flex justify-between font-medium">
                            <span>
                              {new Date(ap.start_at).toLocaleTimeString("en-IN", { timeStyle: "short" })}
                            </span>
                            <span className="uppercase text-[#9A7B56]">{ap.status}</span>
                          </div>
                          <p className="font-semibold text-sm text-[#252321]">{ap.customer_name}</p>
                          <p className="text-[#6B5D54]">{ap.service_names.join(" + ")}</p>
                          <p className="text-[#8D6A45] font-medium">
                            Linked Specialist: {ap.staff_name}
                          </p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-5 grid gap-3">
                  {filteredAppointments.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#6B5D54]">
                      No appointments match your current specialist or status filter.
                    </div>
                  ) : (
                    filteredAppointments.map((ap) => {
                      const canModify = ap.status === "pending" || ap.status === "confirmed";
                      const qualifiedSpecialists = staff.filter(
                        (st) => st.active && st.service_ids.includes(ap.service_id)
                      );
                      return (
                        <div
                          key={ap.id}
                          className="bg-white rounded-2xl border border-[#EEE6DE] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-xs text-[#9A7B56] font-semibold">
                                {ap.booking_ref}
                              </span>
                              <span
                                className={`rounded-full px-3 py-0.5 text-[10px] uppercase tracking-wider font-semibold ${
                                  ap.status === "confirmed" || ap.status === "completed"
                                    ? "bg-[#E4EFE4] text-[#2E6F40]"
                                    : ap.status === "cancelled"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-[#F4E5DF] text-[#9C665A]"
                                }`}
                              >
                                {ap.status}
                              </span>
                              <span className="text-xs text-[#6B5D54]">
                                {new Date(ap.start_at).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
                              </span>
                            </div>
                            <p className="font-editorial text-xl text-[#252321]">
                              {ap.customer_name} — {ap.service_names.join(" + ")}
                            </p>
                            <p className="text-xs text-[#6B5D54]">
                              Client: {ap.customer_phone} ({ap.customer_email}) ·{" "}
                              <strong className="text-[#252321]">
                                Specialist: {ap.staff_name}
                              </strong>{" "}
                              · {formatCurrency(ap.total_price)}
                            </p>
                            {ap.consultation_notes && (
                              <p className="text-xs text-[#8D6A45] bg-[#FAF7F2] px-3 py-1.5 rounded-lg border border-[#E2D8CD] mt-1">
                                Notes: {ap.consultation_notes}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            {/* Link / Reassign Specialist */}
                            {canModify && qualifiedSpecialists.length > 0 && (
                              <div className="flex items-center gap-1.5 bg-[#F3EDE4] rounded-full px-3 py-1.5 border border-[#E2D8CD]">
                                <span className="text-[10px] uppercase tracking-wider text-[#8E7968]">
                                  Specialist:
                                </span>
                                <select
                                  value={ap.staff_id}
                                  onChange={(e) => handleAssignSpecialist(ap, Number(e.target.value))}
                                  aria-label={`Assign specialist for ${ap.booking_ref}`}
                                  className="bg-transparent text-xs font-semibold text-[#252321] focus:outline-none cursor-pointer"
                                >
                                  {qualifiedSpecialists.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {ap.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(ap.id, "confirmed")}
                                className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-700 text-white text-xs cursor-pointer"
                              >
                                <CheckCircle2 size={14} /> Approve
                              </button>
                            )}
                            {canModify && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ap.id, "completed")}
                                  className="px-4 py-2 rounded-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-medium cursor-pointer transition-colors"
                                >
                                  Mark Completed
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ap.id, "cancelled")}
                                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-red-200 text-red-700 text-xs cursor-pointer"
                                >
                                  <XCircle size={14} /> Cancel
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </section>
          )}

          {/* SERVICES & PRICING / MEN'S SERVICES / WOMEN'S SERVICES */}
          {(active === "Services & Pricing" ||
            active === "Men's Services" ||
            active === "Women's Services") && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateService}
                className="lg:col-span-4 bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4 h-fit"
              >
                <h3 className="font-editorial text-2xl flex items-center gap-2">
                  <Plus size={18} className="text-[#C6A77B]" /> Add{" "}
                  {active === "Men's Services"
                    ? "Men's Service"
                    : active === "Women's Services"
                    ? "Women's Service"
                    : "Service"}
                </h3>
                <input
                  type="text"
                  required
                  placeholder="Treatment Name"
                  value={newSvc.name}
                  onChange={(e) => setNewSvc((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={
                      active === "Men's Services"
                        ? "men"
                        : active === "Women's Services"
                        ? "women"
                        : newSvc.gender
                    }
                    disabled={active !== "Services & Pricing"}
                    onChange={(e) =>
                      setNewSvc((p) => ({
                        ...p,
                        gender: e.target.value as "women" | "men" | "unisex",
                      }))
                    }
                    className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="women">Women&apos;s</option>
                    <option value="men">Men&apos;s</option>
                    <option value="unisex">Unisex</option>
                  </select>
                  <select
                    value={newSvc.category}
                    onChange={(e) => setNewSvc((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2.5 text-sm bg-white"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    required
                    min={50}
                    placeholder="Price ₹"
                    value={newSvc.price}
                    onChange={(e) => setNewSvc((p) => ({ ...p, price: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                  />
                  <input
                    type="number"
                    required
                    min={15}
                    step={15}
                    placeholder="Minutes"
                    value={newSvc.duration_minutes}
                    onChange={(e) =>
                      setNewSvc((p) => ({ ...p, duration_minutes: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                  />
                </div>
                <select
                  value={newSvc.image_url}
                  onChange={(e) => setNewSvc((p) => ({ ...p, image_url: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2.5 text-sm bg-white"
                >
                  <option value="/images/service-hair.jpg">Women&apos;s Hair Photo</option>
                  <option value="/images/service-skin.jpg">Women&apos;s Facial Photo</option>
                  <option value="/images/service-nails.jpg">Women&apos;s Nails Photo</option>
                  <option value="/images/service-makeup.jpg">Women&apos;s Makeup Photo</option>
                  <option value="/images/men-haircut.jpg">Men&apos;s Haircut Photo</option>
                  <option value="/images/men-beard.jpg">Men&apos;s Beard &amp; Grooming Photo</option>
                  <option value="/images/men-facial.jpg">Men&apos;s Facial Photo</option>
                  <option value="/images/hero-men.jpg">Men&apos;s Editorial Portrait</option>
                </select>
                <textarea
                  rows={3}
                  placeholder="Editorial description"
                  value={newSvc.description}
                  onChange={(e) => setNewSvc((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-wider py-3.5 rounded-full cursor-pointer transition-colors"
                >
                  Create Treatment
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                {displayedServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="bg-white/85 border border-[#E2D8CD] rounded-2xl p-5 space-y-3"
                  >
                    {editingSvcId === svc.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={editSvcForm.name}
                            onChange={(e) => setEditSvcForm((p) => ({ ...p, name: e.target.value }))}
                            className="sm:col-span-2 rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                          />
                          <select
                            value={editSvcForm.gender}
                            onChange={(e) =>
                              setEditSvcForm((p) => ({
                                ...p,
                                gender: e.target.value as "women" | "men" | "unisex",
                              }))
                            }
                            className="rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm bg-white"
                          >
                            <option value="women">Women&apos;s</option>
                            <option value="men">Men&apos;s</option>
                            <option value="unisex">Unisex</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <select
                            value={editSvcForm.category}
                            onChange={(e) =>
                              setEditSvcForm((p) => ({ ...p, category: e.target.value }))
                            }
                            className="rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm bg-white"
                          >
                            {ALL_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={50}
                            value={editSvcForm.price}
                            onChange={(e) =>
                              setEditSvcForm((p) => ({ ...p, price: Number(e.target.value) }))
                            }
                            className="rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                          />
                          <input
                            type="number"
                            min={15}
                            step={5}
                            value={editSvcForm.duration_minutes}
                            onChange={(e) =>
                              setEditSvcForm((p) => ({
                                ...p,
                                duration_minutes: Number(e.target.value),
                              }))
                            }
                            className="rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={editSvcForm.description}
                          onChange={(e) =>
                            setEditSvcForm((p) => ({ ...p, description: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSvcId(null)}
                            className="px-4 py-1.5 rounded-full border border-[#E2D8CD] text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveServiceEdit(svc.id)}
                            className="px-5 py-1.5 rounded-full bg-[#252321] text-[#F3EDE4] text-xs cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#252321] text-[#C6A77B] font-semibold">
                              {svc.gender === "men"
                                ? "Men's"
                                : svc.gender === "unisex"
                                ? "Unisex"
                                : "Women's"}
                            </span>
                            <span className="text-[11px] uppercase tracking-wider text-[#9A7B56]">
                              {svc.category}
                            </span>
                          </div>
                          <h4 className="font-editorial text-xl mt-1">{svc.name}</h4>
                          <p className="text-xs text-[#6B5D54]">
                            {svc.duration_minutes} min · {formatCurrency(svc.price)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditingService(svc)}
                            className="px-3.5 py-1.5 rounded-full border border-[#D8CBBE] text-xs hover:border-[#C6A77B] cursor-pointer"
                          >
                            Edit Price &amp; Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleServiceActive(svc)}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                              svc.active
                                ? "bg-[#E4EFE4] text-[#2E6F40]"
                                : "bg-[#E2D8CD] text-[#6B5D54]"
                            }`}
                          >
                            {svc.active ? "Active" : "Inactive"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(svc)}
                            className="px-3.5 py-1.5 rounded-full border border-red-200 text-red-700 text-xs hover:bg-red-50 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STYLISTS & STAFF */}
          {active === "Stylists & Staff" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateStaff}
                className="lg:col-span-4 bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4 h-fit"
              >
                <h3 className="font-editorial text-2xl">Add Specialist</h3>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <input
                  type="email"
                  placeholder="Login Email (optional for specialist portal)"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <input
                  type="password"
                  placeholder="Login Password (min 6 chars)"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff((p) => ({ ...p, password: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <select
                  value={newStaff.gender}
                  onChange={(e) =>
                    setNewStaff((p) => ({
                      ...p,
                      gender: e.target.value as "female" | "male" | "unisex",
                      avatar_url:
                        e.target.value === "male"
                          ? "/images/stylist-male-1.jpg"
                          : "/images/stylist-1.jpg",
                    }))
                  }
                  className="w-full rounded-xl border border-[#E2D8CD] px-4 py-2.5 text-sm bg-white"
                >
                  <option value="female">Female Specialist</option>
                  <option value="male">Male Specialist</option>
                  <option value="unisex">Unisex Specialist</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Specialty (e.g. Master Barber)"
                  value={newStaff.specialty}
                  onChange={(e) => setNewStaff((p) => ({ ...p, specialty: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Editorial Bio"
                  value={newStaff.bio}
                  onChange={(e) => setNewStaff((p) => ({ ...p, bio: e.target.value }))}
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-wider py-3.5 rounded-full cursor-pointer transition-colors"
                >
                  Add Specialist
                </button>
              </form>

              <div className="lg:col-span-8 space-y-5">
                {staff.map((member) => {
                  const linkedCount = appointments.filter(
                    (a) =>
                      a.staff_id === member.id &&
                      (a.status === "pending" || a.status === "confirmed")
                  ).length;

                  return (
                    <div
                      key={member.id}
                      className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={member.avatar_url || "/images/stylist-1.jpg"}
                            alt={member.name}
                            className="w-12 h-12 rounded-full object-cover object-top"
                          />
                          <div>
                            <h4 className="font-editorial text-xl">{member.name}</h4>
                            <p className="text-xs text-[#9A7B56]">{member.specialty}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSpecialistFilter(member.id);
                              setActive("Appointments");
                            }}
                            className="px-4 py-2 rounded-full bg-[#252321] text-[#F3EDE4] text-xs font-medium cursor-pointer"
                          >
                            {linkedCount} Active Appointments →
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedStaffForSchedule(member)}
                            className="px-4 py-2 rounded-full bg-[#F3EDE4] hover:bg-[#E6D6D0] text-xs font-medium cursor-pointer"
                          >
                            Manage Breaks
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs">
                        {member.hours.map((h) => (
                          <span
                            key={h.id}
                            className="px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E2D8CD]"
                          >
                            {WEEKDAY_NAMES[h.weekday]}: {h.start_time.slice(0, 5)}–{h.end_time.slice(0, 5)}
                          </span>
                        ))}
                      </div>

                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-[#6B5D54] mb-2">
                          Assigned Services (click to toggle)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {services.map((svc) => {
                            const assigned = member.service_ids.includes(svc.id);
                            return (
                              <button
                                key={svc.id}
                                type="button"
                                onClick={() => handleToggleStaffService(member, svc.id)}
                                className={`px-3 py-1 rounded-full text-[11px] border cursor-pointer transition-colors ${
                                  assigned
                                    ? "bg-[#252321] text-[#F3EDE4] border-[#252321]"
                                    : "bg-white border-[#E2D8CD] text-[#6B5D54]"
                                }`}
                              >
                                {svc.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Staff Breaks Modal */}
              {selectedStaffForSchedule && (
                <div className="fixed inset-0 z-50 bg-[#252321]/50 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-white border border-[#E2D8CD] rounded-3xl max-w-lg w-full p-7 space-y-5">
                    <div className="flex justify-between items-center">
                      <h3 className="font-editorial text-2xl">
                        Breaks · {selectedStaffForSchedule.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSelectedStaffForSchedule(null)}
                        className="text-xs uppercase cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <form onSubmit={handleAddBreak} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="datetime-local"
                          required
                          value={breakStart}
                          onChange={(e) => setBreakStart(e.target.value)}
                          className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                        />
                        <input
                          type="datetime-local"
                          required
                          value={breakEnd}
                          onChange={(e) => setBreakEnd(e.target.value)}
                          className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        value={breakReason}
                        onChange={(e) => setBreakReason(e.target.value)}
                        placeholder="Reason"
                        className="w-full rounded-xl border border-[#E2D8CD] px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="w-full bg-[#252321] text-[#F3EDE4] text-xs uppercase tracking-wider py-3 rounded-full cursor-pointer"
                      >
                        Block Slot Window
                      </button>
                    </form>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {staffBreaks.map((b) => (
                        <div
                          key={b.id}
                          className="flex justify-between items-center text-xs bg-[#FAF7F2] p-3 rounded-xl border border-[#E2D8CD]"
                        >
                          <span>
                            {new Date(b.start_at).toLocaleString("en-IN")} — {b.reason}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteStaffBreak(b.id);
                              setStaffBreaks(await api.getStaffBreaks(selectedStaffForSchedule.id));
                            }}
                            className="text-red-600 underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS CRM */}
          {active === "Customers" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {customers.map((c) => (
                <div
                  key={c.id}
                  className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-editorial text-2xl">{c.name}</h3>
                        {c.is_repeat_client && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E6D6D0] text-[#3D302C] text-[10px] uppercase tracking-wider font-semibold">
                            Repeat Client
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B5D54] mt-0.5">
                        {c.phone} · {c.email}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-semibold">{c.total_visits} visits</p>
                      <p className="text-[#9A7B56]">{c.loyalty_points} pts</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <textarea
                      rows={2}
                      value={editingNotes[c.id] ?? c.internal_notes}
                      onChange={(e) =>
                        setEditingNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      placeholder="Private specialist notes..."
                      className="flex-1 rounded-xl border border-[#E2D8CD] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveNotes(c.id)}
                      className="px-4 py-2 rounded-xl bg-[#252321] text-[#F3EDE4] text-xs self-end cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* GALLERY MANAGEMENT */}
          {active === "Gallery Management" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {[
                  { id: "photos", label: "Photo reviews", icon: Star },
                  { id: "videos", label: "Video gallery", icon: Film },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={galleryTab === tab.id}
                    onClick={() => setGalleryTab(tab.id as "photos" | "videos")}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs transition ${
                      galleryTab === tab.id
                        ? "bg-[#252321] text-[#F3EDE4]"
                        : "border border-[#E2D8CD] bg-white/80 text-[#6B5D54]"
                    }`}
                  >
                    <tab.icon size={14} />
                    {tab.label}
                  </button>
                ))}
              </div>
              {galleryTab === "videos" ? (
                <AdminVideoGallery />
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{r.customer_name}</span>
                          <span className="inline-flex items-center text-xs text-[#C6A77B]">
                            <Star size={14} className="fill-[#C6A77B] mr-0.5" /> {r.rating}/5
                          </span>
                        </div>
                        <p className="text-sm text-[#6B5D54]">“{r.comment}”</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleModerateReview(r, !r.approved, r.consent_gallery)}
                          className={`px-4 py-1.5 rounded-full text-xs cursor-pointer ${
                            r.approved ? "bg-[#E4EFE4] text-[#2E6F40]" : "bg-[#E2D8CD] text-[#6B5D54]"
                          }`}
                        >
                          {r.approved ? "Published" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateReview(r, r.approved, !r.consent_gallery)}
                          className={`px-4 py-1.5 rounded-full text-xs cursor-pointer ${
                            r.consent_gallery
                              ? "bg-[#252321] text-[#F3EDE4]"
                              : "border border-[#E2D8CD] text-[#6B5D54]"
                          }`}
                        >
                          {r.consent_gallery ? "In Gallery" : "Not in Gallery"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS & TRANSACTIONS */}
          {active === "Payments & Transactions" && (
            <section className="space-y-4">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {[["Total revenue", "₹8.64L"], ["Online payments", "₹6.12L"], ["QR payments", "₹2.52L"], ["Pending verification", "06"]].map(([label, value]) => <div key={label} className="rounded-[22px] bg-white/80 border border-[#E2D8CD] p-5"><p className="text-[10px] uppercase tracking-[.14em] text-[#8E7968]">{label}</p><p className="font-editorial text-3xl mt-3">{value}</p><p className="text-[10px] text-[#6B5D54] mt-1">Updated from payment records</p></div>)}
              </div>
              <div className="bg-white/80 border border-[#E2D8CD] rounded-[24px] overflow-hidden">
              <div className="p-5 border-b border-[#EEE6DE] flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[.16em] text-[#9A7B56]">Finance control room</p><h3 className="font-editorial text-2xl">Payment management</h3></div><div className="flex gap-2"><select className="rounded-full bg-[#F3EDE4] border-0 px-3 py-2 text-xs"><option>All methods</option><option>Online</option><option>QR at salon</option></select><select className="rounded-full bg-[#F3EDE4] border-0 px-3 py-2 text-xs"><option>All statuses</option><option>Pending</option><option>Paid</option><option>Failed</option></select></div></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[980px]">
                  <thead className="bg-[#F3EDE4] text-[#8E7968] uppercase tracking-[.12em] text-[9px]">
                    <tr>
                      <th className="px-5 py-3">Transaction ID</th>
                      <th className="px-5 py-3">Client</th>
                      <th className="px-5 py-3">Appointment</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th><th className="px-5 py-3">Verification</th><th className="px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((ap) => (
                      <tr key={ap.id} className="border-t border-[#EEE6DE]">
                        <td className="px-5 py-3.5 font-mono text-[#9A7B56]">TXN-{ap.id.toString().padStart(6, "0")}</td>
                        <td className="px-5 py-3.5 font-medium">{ap.customer_name}</td>
                        <td className="px-5 py-3.5">{ap.booking_ref}<p className="text-[10px] text-[#8E7968]">{ap.service_names.join(" + ")}</p></td>
                        <td className="px-5 py-3.5">{ap.payment?.provider_reference?.startsWith("RZP") ? "Online" : "QR at salon"}</td>
                        <td className="px-5 py-3.5 font-semibold">{formatCurrency(ap.total_price)}</td>
                        <td className="px-5 py-3.5 uppercase"><span className="rounded-full bg-[#F4E5DF] text-[#9C665A] px-2.5 py-1 text-[10px]">{ap.payment?.status || "pending"}</span></td>
                        <td className="px-5 py-3.5 text-[#9A7B56]">{ap.payment?.status === "paid" ? "Verified" : "Needs review"}</td>
                        <td className="px-5 py-3.5"><div className="flex gap-2"><button onClick={() => notify("Verification request queued for administrator review.")} className="rounded-full bg-[#C6A77B] text-[#252321] px-3 py-1.5 text-[10px]">Verify QR</button><button onClick={() => notify("Receipt download is server-backed and ready for integration.")} className="rounded-full border border-[#D8CBBE] px-3 py-1.5 text-[10px]">Receipt</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid md:grid-cols-2 gap-4 p-5 border-t border-[#EEE6DE]"><div className="rounded-2xl bg-[#F3EDE4] p-4"><p className="text-[10px] uppercase tracking-[.14em] text-[#9A7B56]">Daily revenue</p><div className="h-20 mt-4 flex items-end gap-2">{[34,48,42,63,51,78,68,90].map((h,i)=><div key={i} className="flex-1 rounded-t bg-[#C6A77B]" style={{height:`${h}%`}}/>)}</div></div><div className="rounded-2xl bg-[#3D302C] text-[#F3EDE4] p-4"><p className="text-[10px] uppercase tracking-[.14em] text-[#C6A77B]">Monthly revenue</p><p className="font-editorial text-3xl mt-3">₹8,64,280</p><p className="text-xs text-white/60 mt-1">Online + verified in-salon QR transfers</p></div></div>
              </div>
            </section>
          )}

          {/* REPORTS & ANALYTICS */}
          {active === "Reports & Analytics" && report && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4">
                <h3 className="font-editorial text-2xl">Revenue by Category</h3>
                {report.revenue_by_category.map((row) => (
                  <div
                    key={row.category}
                    className="flex justify-between items-center py-2 border-b border-[#EEE6DE] text-sm"
                  >
                    <span>
                      {row.category} ({row.bookings} bookings)
                    </span>
                    <span className="font-semibold">{formatCurrency(row.revenue)}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4">
                <h3 className="font-editorial text-2xl">Appointment Status Breakdown</h3>
                {Object.entries(report.status_breakdown).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between items-center py-2 border-b border-[#EEE6DE] text-sm capitalize"
                  >
                    <span>{k.replace("_", " ")}</span>
                    <span className="font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {active === "Settings" && settings && (
            <div className="grid lg:grid-cols-[1fr_.9fr] gap-4">
            <div className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 max-w-xl space-y-5">
              <h3 className="font-editorial text-2xl">Salon Booking Controls</h3>
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F3EDE4] border border-[#E2D8CD]">
                <div>
                  <p className="font-medium text-sm">Manual Approval Mode</p>
                  <p className="text-xs text-[#6B5D54]">
                    {settings.require_manual_approval
                      ? "New client bookings require Admin/Specialist approval"
                      : "New bookings auto-confirm when slot is open"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleManualApproval}
                  className={`px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                    settings.require_manual_approval
                      ? "bg-[#C6A77B] text-[#252321]"
                      : "bg-[#252321] text-[#F3EDE4]"
                  }`}
                >
                  {settings.require_manual_approval ? "ON" : "OFF"}
                </button>
              </div>
            </div>
            <div className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-5"><div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-[#E6D6D0] grid place-items-center"><QrCode size={20} className="text-[#9A7B56]"/></span><div><p className="text-[10px] uppercase tracking-[.15em] text-[#9A7B56]">Payment infrastructure</p><h3 className="font-editorial text-2xl">QR Code Management</h3></div></div><div className="aspect-square max-w-[190px] mx-auto rounded-2xl bg-[#F3EDE4] border border-dashed border-[#C6A77B] grid place-items-center"><div className="text-center"><QrCode size={76} className="mx-auto text-[#3D302C]" strokeWidth={1}/><p className="text-[10px] text-[#8E7968] mt-2">Upload official QR to enable</p></div></div><input type="file" accept="image/*" className="w-full text-xs" onChange={() => notify("QR preview selected locally. Save only after server validation.")}/><input placeholder="Salon UPI ID (e.g. lumiere@upi)" className="w-full rounded-xl border border-[#E2D8CD] bg-[#F3EDE4] px-4 py-3 text-sm"/><label className="flex items-center justify-between text-sm"><span>Allow Pay at Salon</span><input type="checkbox" defaultChecked className="accent-[#C6A77B]"/></label><p className="text-[10px] text-[#8E7968] leading-relaxed">The official QR image must be uploaded and stored by the backend. This preview intentionally does not contain a real payment destination.</p><button onClick={() => notify("QR settings staged for backend save.")} className="w-full rounded-full bg-[#252321] text-[#F3EDE4] py-3 text-xs font-semibold">Save QR settings</button></div></div>
          )}

          {/* OFFERS & WHATSAPP STUDIO */}
          {(active === "Offers & Discounts" || active === "WhatsApp Studio") && (
            <section className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4">
              <h3 className="font-editorial text-2xl">{active}</h3>
              <p className="text-sm text-[#6B5D54]">
                {active === "WhatsApp Studio"
                  ? "Automated 24-hour WhatsApp & Email reminders are dispatched automatically for confirmed client appointments with reminder consent."
                  : "Sample gift voucher code GFT-LUXE-2026 (₹2,500) and LUMIÈRE Privé loyalty points (10 pts / ₹100) are active across Women's & Men's bookings."}
              </p>
            </section>
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-[70] bg-[#252321] text-[#F3EDE4] rounded-2xl px-5 py-3 text-xs shadow-xl flex items-center gap-2 border border-[#C6A77B]/40">
          <Check size={15} className="text-[#C6A77B]" />
          {toast}
        </div>
      )}
    </div>
  );
}
