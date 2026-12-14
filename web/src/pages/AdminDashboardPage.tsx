import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Film,
  Plus,
  Scissors,
  Shield,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { api } from "../lib/api";
import { AdminVideoGallery } from "../components/AdminVideoGallery";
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

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function AdminDashboardPage() {
  const { user, login, loading: authLoading } = useAuth();
  const { isKn, t } = useLanguage();
  const [tab, setTab] = useState<"appointments" | "services" | "staff" | "crm" | "gallery">("appointments");
  const [gallerySubtab, setGallerySubtab] = useState<"photos" | "videos">("photos");

  const [loginEmail, setLoginEmail] = useState("admin@atelierbeauty.in");
  const [loginPass, setLoginPass] = useState("AtelierAdmin!23");
  const [authError, setAuthError] = useState("");

  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [settings, setSettings] = useState<SalonSettings | null>(null);
  const [appointments, setAppointments] = useState<Booking[]>([]);
  const [apptView, setApptView] = useState<"list" | "calendar">("list");
  const [statusFilter, setStatusFilter] = useState("all");

  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [customers, setCustomers] = useState<CustomerCRM[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Services filter & inline editor
  const [svcGenderFilter, setSvcGenderFilter] = useState<"all" | "women" | "men">("all");
  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [editSvcForm, setEditSvcForm] = useState({
    name: "",
    category: "Hair",
    gender: "women" as "women" | "men" | "unisex",
    description: "",
    price: 999,
    duration_minutes: 60,
  });

  // New Service Form
  const [newSvc, setNewSvc] = useState({
    name: "",
    category: "Hair",
    gender: "women" as "women" | "men" | "unisex",
    description: "",
    price: 999,
    duration_minutes: 60,
    image_url: "/images/service-hair.jpg",
  });

  // New Staff Form
  const [newStaff, setNewStaff] = useState({
    name: "",
    gender: "female" as "female" | "male" | "unisex",
    specialty: "",
    bio: "",
    avatar_url: "/images/stylist-1.jpg",
    service_ids: [] as number[],
  });

  // Staff schedule & breaks inspector
  const [selectedStaffForSchedule, setSelectedStaffForSchedule] = useState<StaffMember | null>(null);
  const [staffBreaks, setStaffBreaks] = useState<StaffBreak[]>([]);
  const [breakStart, setBreakStart] = useState("");
  const [breakEnd, setBreakEnd] = useState("");
  const [breakReason, setBreakReason] = useState("Atelier Break");

  // CRM notes editor
  const [editingNotes, setEditingNotes] = useState<Record<number, string>>({});

  const loadAll = async () => {
    try {
      const [rep, setgs, appts, svcs, stf, crms, revs] = await Promise.all([
        api.getAdminReports(),
        api.getSalonSettings(),
        api.getAdminAppointments(statusFilter),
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
      setErrorMsg(err instanceof Error ? err.message : "Failed to load admin data");
    }
  };

  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "staff")) {
      loadAll();
    }
  }, [user, statusFilter]);

  useEffect(() => {
    if (selectedStaffForSchedule) {
      api.getStaffBreaks(selectedStaffForSchedule.id).then(setStaffBreaks).catch(() => {});
    }
  }, [selectedStaffForSchedule]);

  const appointmentsByDate = useMemo(() => {
    const groups: Record<string, Booking[]> = {};
    for (const ap of appointments) {
      const dateKey = new Date(ap.start_at).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(ap);
    }
    return Object.entries(groups);
  }, [appointments]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      await login(loginEmail, loginPass);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const handleToggleManualApproval = async () => {
    if (!settings) return;
    try {
      const updated = await api.updateSalonSettings({
        require_manual_approval: !settings.require_manual_approval,
      });
      setSettings(updated);
      setFeedback(
        updated.require_manual_approval
          ? "Manual approval mode enabled: new bookings enter Pending state."
          : "Instant confirmation mode enabled."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can change salon settings");
    }
  };

  const handleStatusChange = async (id: number, status: Booking["status"]) => {
    setErrorMsg("");
    setFeedback("");
    try {
      await api.updateBookingStatus(id, status);
      setFeedback(`Appointment updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update status");
    }
  };

  const filteredServices = useMemo(() => {
    if (svcGenderFilter === "all") return services;
    return services.filter((s) => (s.gender || "women") === svcGenderFilter);
  }, [services, svcGenderFilter]);

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await api.createService({ ...newSvc, active: true });
      setNewSvc({
        name: "",
        category: newSvc.gender === "men" ? "Hair Services" : "Hair",
        gender: newSvc.gender,
        description: "",
        price: 999,
        duration_minutes: 60,
        image_url: newSvc.gender === "men" ? "/images/men-haircut.jpg" : "/images/service-hair.jpg",
      });
      setFeedback("Service added to catalog.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create service");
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
    setFeedback("");
    try {
      await api.updateService(svcId, editSvcForm);
      setEditingSvcId(null);
      setFeedback("Service details updated.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update service");
    }
  };

  const handleDeleteService = async (svc: Service) => {
    setErrorMsg("");
    setFeedback("");
    try {
      await api.deleteService(svc.id, true);
      setFeedback(`Removed or archived "${svc.name}".`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete service");
    }
  };

  const handleToggleServiceActive = async (svc: Service) => {
    try {
      await api.updateService(svc.id, { active: !svc.active });
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Only admins can modify services");
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await api.createStaff({
        ...newStaff,
        hours: [0, 1, 2, 3, 4, 5].map((wd) => ({
          weekday: wd,
          start_time: "10:00:00",
          end_time: "20:00:00",
        })),
      });
      setNewStaff({
        name: "",
        gender: "female",
        specialty: "",
        bio: "",
        avatar_url: "/images/stylist-1.jpg",
        service_ids: [],
      });
      setFeedback("Stylist added with Mon–Sat 10:00–20:00 default hours.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add stylist");
    }
  };

  const handleToggleStaffService = async (member: StaffMember, serviceId: number) => {
    const exists = member.service_ids.includes(serviceId);
    const updatedIds = exists
      ? member.service_ids.filter((id) => id !== serviceId)
      : [...member.service_ids, serviceId];
    try {
      await api.updateStaff(member.id, { service_ids: updatedIds });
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
      setFeedback("Break / day-off blocked from availability.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add break");
    }
  };

  const handleSaveNotes = async (customerId: number) => {
    const note = editingNotes[customerId];
    if (note === undefined) return;
    try {
      await api.updateCustomerNotes(customerId, note);
      setFeedback("Private staff CRM notes saved.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save notes");
    }
  };

  const handleModerateReview = async (review: Review, approved: boolean, consent_gallery?: boolean) => {
    try {
      await api.moderateReview(review.id, approved, consent_gallery);
      setFeedback("Review moderation updated.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Moderation failed");
    }
  };

  if (authLoading) {
    return <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-[#57534E]">{isKn ? "ಸ್ಟುಡಿಯೋ ಲೋಡ್ ಆಗುತ್ತಿದೆ..." : "Loading studio..."}</div>;
  }

  if (!user || (user.role !== "admin" && user.role !== "staff")) {
    return (
      <div className="max-w-md mx-auto px-6 py-16 animate-editorial-enter">
        <div className="bg-white border border-[#E6DFD5] rounded-3xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <Shield className="w-8 h-8 text-[#9A7B56] mx-auto" />
            <h1 className="font-editorial text-3xl text-[#1C1917]">{isKn ? "ಅಟೆಲಿಯರ್ ಸ್ಟುಡಿಯೋ ಸೈನ್ ಇನ್" : "Atelier Studio Sign In"}</h1>
            <p className="text-xs text-[#57534E]">
              {isKn ? "ಸಲೂನ್ ಸಿಬ್ಬಂದಿ ಮತ್ತು ನಿರ್ವಾಹಕರಿಗೆ ಮಾತ್ರ ಸೀಮಿತ." : "Restricted to salon staff & administrators."}
            </p>
          </div>
          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">{isKn ? "ಸಿಬ್ಬಂದಿ ಇಮೇಲ್" : "Staff Email"}</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">{t.common.password}</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] py-3.5 rounded-full transition-colors cursor-pointer"
            >
              {isKn ? "ಅಟೆಲಿಯರ್ ಸ್ಟುಡಿಯೋ ಪ್ರವೇಶಿಸಿ" : "Enter Atelier Studio"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 lg:py-14 animate-editorial-enter space-y-8">
      {/* Header + Manual Approval Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E6DFD5] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
            {user.role.toUpperCase()} · {user.name}
          </p>
          <h1 className="font-editorial text-4xl font-medium text-[#1C1917] mt-1">
            {t.adminPage.dashboardTitle}
          </h1>
        </div>

        {settings && (
          <div className="flex items-center gap-3 bg-[#F3EFE8] border border-[#E6DFD5] px-5 py-3 rounded-2xl">
            <div className="text-xs">
              <p className="font-medium text-[#1C1917]">{isKn ? "ಹಸ್ತಚಾಲಿತ ಅನುಮೋದನೆ ವಿಧಾನ" : "Manual Approval Mode"}</p>
              <p className="text-[#57534E]">
                {settings.require_manual_approval
                  ? isKn ? "ಹೊಸ ಬುಕಿಂಗ್‌ಗಳಿಗೆ ಅನುಮೋದನೆ ಅಗತ್ಯ" : "New bookings require approval"
                  : isKn ? "ಲಭ್ಯ ಸ್ಲಾಟ್‌ಗಳನ್ನು ಸ್ವಯಂ-ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ" : "Auto-confirming valid slots"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleManualApproval}
              className={`px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer ${
                settings.require_manual_approval
                  ? "bg-[#9A7B56] text-white"
                  : "bg-[#1C1917] text-[#FAF8F5]"
              }`}
            >
              {settings.require_manual_approval ? (isKn ? "ಚಾಲನೆ" : "ON") : isKn ? "ಸ್ಥಗಿತ" : "OFF"}
            </button>
          </div>
        )}
      </div>

      {/* Overview KPIs */}
      {report && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: isKn ? "ಇಂದಿನ ಭೇಟಿಗಳು" : "Today's Visits", value: report.kpis.today_appointments },
            { label: isKn ? "ಒಟ್ಟು ಗ್ರಾಹಕರು" : "Total Clients", value: report.kpis.total_customers },
            { label: isKn ? "ಮುಂಬರುವ" : "Upcoming", value: report.kpis.upcoming_bookings },
            { label: isKn ? "ಮಾಸಿಕ ಆದಾಯ" : "Monthly Revenue", value: formatCurrency(report.kpis.monthly_revenue) },
            { label: isKn ? "ರದ್ದತಿ ದರ" : "Cancellation Rate", value: `${report.kpis.cancellation_rate}%` },
            { label: isKn ? "ಬಾಕಿ ವಿನಂತಿಗಳು" : "Pending Requests", value: report.kpis.pending_approvals },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-[#E6DFD5] rounded-2xl p-5">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#57534E]">{kpi.label}</p>
              <p className="font-editorial text-2xl sm:text-3xl text-[#1C1917] mt-1">{kpi.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "appointments", label: t.adminPage.tabs.appointments, icon: Calendar },
          { id: "services", label: t.adminPage.tabs.services, icon: Scissors },
          { id: "staff", label: t.adminPage.tabs.staff, icon: Clock },
          { id: "crm", label: t.adminPage.tabs.crm, icon: Users },
          { id: "gallery", label: "Gallery Management", icon: Film },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                tab === item.id
                  ? "bg-[#1C1917] text-[#FAF8F5]"
                  : "bg-[#F3EFE8] text-[#57534E] hover:bg-[#E6DFD5]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {tab === "gallery" && (
        <div className="flex flex-wrap gap-2 border-b border-[#E6DFD5] pb-4">
          {[
            { id: "photos", label: "Photo Gallery" },
            { id: "videos", label: "Video Gallery" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setGallerySubtab(item.id as "photos" | "videos")}
              className={`rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.12em] transition-colors ${
                gallerySubtab === item.id
                  ? "bg-[#3D302C] text-[#F3EDE4]"
                  : "bg-white text-[#57534E] hover:bg-[#F3EFE8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {tab === "gallery" && gallerySubtab === "videos" && <AdminVideoGallery />}

      {/* TAB: APPOINTMENTS */}
      {tab === "appointments" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {["all", "pending", "confirmed", "completed", "cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider cursor-pointer ${
                    statusFilter === st
                      ? "bg-[#9A7B56] text-white"
                      : "bg-white border border-[#E6DFD5] text-[#57534E]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setApptView("list")}
                className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider cursor-pointer ${
                  apptView === "list" ? "bg-[#1C1917] text-white" : "bg-white border border-[#E6DFD5]"
                }`}
              >
                List View
              </button>
              <button
                type="button"
                onClick={() => setApptView("calendar")}
                className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider cursor-pointer ${
                  apptView === "calendar" ? "bg-[#1C1917] text-white" : "bg-white border border-[#E6DFD5]"
                }`}
              >
                Calendar Groups
              </button>
            </div>
          </div>

          {apptView === "list" ? (
            <div className="space-y-3">
              {appointments.map((ap) => (
                <div
                  key={ap.id}
                  className="bg-white border border-[#E6DFD5] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#9A7B56] font-semibold">
                        {ap.booking_ref}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] uppercase tracking-wider bg-[#F3EFE8] text-[#1C1917]">
                        {ap.status}
                      </span>
                      <span className="text-xs text-[#57534E]">
                        {new Date(ap.start_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                    </div>
                    <p className="font-editorial text-xl text-[#1C1917]">
                      {ap.customer_name} — {ap.service_names.join(" + ")}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      Stylist: {ap.staff_name} · {ap.customer_phone} · {formatCurrency(ap.total_price)}
                    </p>
                    {ap.consultation_notes && (
                      <p className="text-xs text-[#9A7B56] bg-[#FAF8F5] px-3 py-1.5 rounded-lg border border-[#E6DFD5] mt-1">
                        Notes: {ap.consultation_notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ap.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(ap.id, "confirmed")}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-700 text-white text-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {(ap.status === "pending" || ap.status === "confirmed") && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(ap.id, "completed")}
                          className="px-4 py-2 rounded-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs cursor-pointer"
                        >
                          Mark Completed
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(ap.id, "cancelled")}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-red-200 text-red-700 text-xs cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {appointmentsByDate.map(([dateLabel, items]) => (
                <div key={dateLabel} className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-3">
                  <h3 className="font-editorial text-xl text-[#1C1917] border-b border-[#E6DFD5] pb-2">
                    {dateLabel}
                  </h3>
                  {items.map((ap) => (
                    <div key={ap.id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] text-xs space-y-1">
                      <div className="flex justify-between font-medium">
                        <span>
                          {new Date(ap.start_at).toLocaleTimeString("en-IN", { timeStyle: "short" })}
                        </span>
                        <span className="uppercase text-[#9A7B56]">{ap.status}</span>
                      </div>
                      <p className="font-medium text-sm text-[#1C1917]">{ap.customer_name}</p>
                      <p className="text-[#57534E]">
                        {ap.service_names.join(" + ")} · {ap.staff_name}
                      </p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SERVICES */}
      {tab === "services" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleCreateService} className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-3xl p-6 space-y-4 h-fit">
            <h2 className="font-editorial text-2xl text-[#1C1917] flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#9A7B56]" /> Add Service
            </h2>
            <input
              type="text"
              required
              placeholder="Treatment Name"
              value={newSvc.name}
              onChange={(e) => setNewSvc((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSvc.gender}
                onChange={(e) => {
                  const g = e.target.value as "women" | "men" | "unisex";
                  setNewSvc((p) => ({
                    ...p,
                    gender: g,
                    category: g === "men" ? "Hair Services" : "Hair",
                    image_url: g === "men" ? "/images/men-haircut.jpg" : "/images/service-hair.jpg",
                  }));
                }}
                className="w-full rounded-xl border border-[#E6DFD5] px-3 py-2.5 text-sm bg-white"
              >
                <option value="women">Women&apos;s</option>
                <option value="men">Men&apos;s</option>
                <option value="unisex">Unisex</option>
              </select>
              <select
                value={newSvc.category}
                onChange={(e) => setNewSvc((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-[#E6DFD5] px-3 py-2.5 text-sm bg-white"
              >
                {[
                  "Hair",
                  "Skin",
                  "Nails",
                  "Makeup",
                  "Hair Services",
                  "Beard & Grooming",
                  "Skin & Facial",
                  "Premium Packages",
                ].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min={100}
                placeholder="Price ₹"
                value={newSvc.price}
                onChange={(e) => setNewSvc((p) => ({ ...p, price: Number(e.target.value) }))}
                className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
              />
              <input
                type="number"
                required
                min={15}
                step={15}
                placeholder="Minutes"
                value={newSvc.duration_minutes}
                onChange={(e) => setNewSvc((p) => ({ ...p, duration_minutes: Number(e.target.value) }))}
                className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
              />
            </div>
            <select
              value={newSvc.image_url}
              onChange={(e) => setNewSvc((p) => ({ ...p, image_url: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm bg-white"
            >
              <option value="/images/service-hair.jpg">Women&apos;s Hair Photo</option>
              <option value="/images/service-skin.jpg">Women&apos;s Facial Photo</option>
              <option value="/images/service-nails.jpg">Women&apos;s Nails Photo</option>
              <option value="/images/service-makeup.jpg">Women&apos;s Makeup Photo</option>
              <option value="/images/men-haircut.jpg">Men&apos;s Haircut Photo</option>
              <option value="/images/men-beard.jpg">Men&apos;s Beard &amp; Grooming Photo</option>
              <option value="/images/men-facial.jpg">Men&apos;s Skin &amp; Facial Photo</option>
              <option value="/images/hero-men.jpg">Men&apos;s Premium Portrait</option>
            </select>
            <textarea
              rows={3}
              placeholder="Editorial description"
              value={newSvc.description}
              onChange={(e) => setNewSvc((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs uppercase tracking-wider py-3.5 rounded-full cursor-pointer"
            >
              Create Treatment
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {/* Experience Filter (All / Women's Services / Men's Services) */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E6DFD5] rounded-2xl p-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: `All Services (${services.length})` },
                  {
                    id: "women",
                    label: `Women's Services (${services.filter((s) => (s.gender || "women") === "women").length})`,
                  },
                  {
                    id: "men",
                    label: `Men's Services (${services.filter((s) => s.gender === "men").length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSvcGenderFilter(f.id as "all" | "women" | "men")}
                    className={`px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider cursor-pointer transition-colors ${
                      svcGenderFilter === f.id
                        ? "bg-[#1C1917] text-[#FAF8F5]"
                        : "bg-[#F3EFE8] text-[#57534E] hover:bg-[#E6DFD5]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredServices.map((svc) => (
              <div
                key={svc.id}
                className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4"
              >
                {editingSvcId === svc.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editSvcForm.name}
                        onChange={(e) => setEditSvcForm((p) => ({ ...p, name: e.target.value }))}
                        className="sm:col-span-2 rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm"
                        placeholder="Service name"
                      />
                      <select
                        value={editSvcForm.gender}
                        onChange={(e) =>
                          setEditSvcForm((p) => ({
                            ...p,
                            gender: e.target.value as "women" | "men" | "unisex",
                          }))
                        }
                        className="rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm bg-white"
                      >
                        <option value="women">Women&apos;s</option>
                        <option value="men">Men&apos;s</option>
                        <option value="unisex">Unisex</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={editSvcForm.category}
                        onChange={(e) => setEditSvcForm((p) => ({ ...p, category: e.target.value }))}
                        className="rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm bg-white"
                      >
                        {[
                          "Hair",
                          "Skin",
                          "Nails",
                          "Makeup",
                          "Hair Services",
                          "Beard & Grooming",
                          "Skin & Facial",
                          "Premium Packages",
                        ].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={50}
                        value={editSvcForm.price}
                        onChange={(e) => setEditSvcForm((p) => ({ ...p, price: Number(e.target.value) }))}
                        className="rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm"
                        placeholder="Price ₹"
                      />
                      <input
                        type="number"
                        min={15}
                        step={5}
                        value={editSvcForm.duration_minutes}
                        onChange={(e) =>
                          setEditSvcForm((p) => ({ ...p, duration_minutes: Number(e.target.value) }))
                        }
                        className="rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm"
                        placeholder="Duration (min)"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={editSvcForm.description}
                      onChange={(e) => setEditSvcForm((p) => ({ ...p, description: e.target.value }))}
                      className="w-full rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm"
                      placeholder="Description"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSvcId(null)}
                        className="px-4 py-1.5 rounded-full border border-[#E6DFD5] text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveServiceEdit(svc.id)}
                        className="px-5 py-1.5 rounded-full bg-[#1C1917] text-[#FAF8F5] text-xs font-medium cursor-pointer"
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
                          {svc.gender === "men" ? "Men's" : svc.gender === "unisex" ? "Unisex" : "Women's"}
                        </span>
                        <span className="text-[11px] uppercase tracking-wider text-[#9A7B56]">{svc.category}</span>
                      </div>
                      <h3 className="font-editorial text-xl text-[#1C1917] mt-1">{svc.name}</h3>
                      <p className="text-xs text-[#57534E]">
                        {svc.duration_minutes} min · {formatCurrency(svc.price)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditingService(svc)}
                        className="px-3.5 py-1.5 rounded-full border border-[#E6DFD5] text-xs hover:border-[#9A7B56] cursor-pointer"
                      >
                        Edit Price &amp; Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleServiceActive(svc)}
                        className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                          svc.active ? "bg-emerald-100 text-emerald-800" : "bg-[#E6DFD5] text-[#57534E]"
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

      {/* TAB: STAFF & SCHEDULES */}
      {tab === "staff" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleCreateStaff} className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-3xl p-6 space-y-4 h-fit">
            <h2 className="font-editorial text-2xl text-[#1C1917]">Add Stylist</h2>
            <input
              type="text"
              required
              placeholder="Stylist Name"
              value={newStaff.name}
              onChange={(e) => setNewStaff((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
            />
            <select
              value={newStaff.gender}
              onChange={(e) =>
                setNewStaff((p) => ({
                  ...p,
                  gender: e.target.value as "female" | "male" | "unisex",
                  avatar_url:
                    e.target.value === "male" ? "/images/stylist-male-1.jpg" : "/images/stylist-1.jpg",
                }))
              }
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm bg-white"
            >
              <option value="female">Female Stylist</option>
              <option value="male">Male Stylist</option>
              <option value="unisex">Unisex Specialist</option>
            </select>
            <input
              type="text"
              required
              placeholder="Specialty (e.g. Color Director)"
              value={newStaff.specialty}
              onChange={(e) => setNewStaff((p) => ({ ...p, specialty: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Short Editorial Bio"
              value={newStaff.bio}
              onChange={(e) => setNewStaff((p) => ({ ...p, bio: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs uppercase tracking-wider py-3.5 rounded-full cursor-pointer"
            >
              Add Stylist
            </button>
          </form>

          <div className="lg:col-span-8 space-y-5">
            {staff.map((member) => (
              <div key={member.id} className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatar_url || "/images/stylist-1.jpg"}
                      alt={member.name}
                      className="w-12 h-12 rounded-full object-cover object-top"
                    />
                    <div>
                      <h3 className="font-editorial text-xl text-[#1C1917]">{member.name}</h3>
                      <p className="text-xs text-[#9A7B56]">{member.specialty}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStaffForSchedule(member)}
                    className="px-4 py-2 rounded-full bg-[#F3EFE8] hover:bg-[#E6DFD5] text-xs font-medium cursor-pointer"
                  >
                    Manage Breaks & Days Off
                  </button>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#57534E] mb-2">
                    Working Hours
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {member.hours.map((h) => (
                      <span key={h.id} className="px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E6DFD5]">
                        {WEEKDAY_NAMES[h.weekday]}: {h.start_time.slice(0, 5)}–{h.end_time.slice(0, 5)}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#57534E] mb-2">
                    Assigned Services (click to toggle)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {services.map((svc) => {
                      const assigned = member.service_ids.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleToggleStaffService(member, svc.id)}
                          className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                            assigned
                              ? "bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]"
                              : "bg-white text-[#57534E] border-[#E6DFD5]"
                          }`}
                        >
                          {svc.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}

            {selectedStaffForSchedule && (
              <div className="bg-[#F3EFE8] border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-editorial text-xl">
                    Breaks & Time Off — {selectedStaffForSchedule.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedStaffForSchedule(null)}
                    className="text-xs underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <form onSubmit={handleAddBreak} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="datetime-local"
                    required
                    value={breakStart}
                    onChange={(e) => setBreakStart(e.target.value)}
                    className="rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={breakEnd}
                    onChange={(e) => setBreakEnd(e.target.value)}
                    className="rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={breakReason}
                    onChange={(e) => setBreakReason(e.target.value)}
                    placeholder="Reason"
                    className="rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1C1917] text-white text-xs uppercase tracking-wider py-2 cursor-pointer"
                  >
                    Block Time
                  </button>
                </form>
                <div className="space-y-2">
                  {staffBreaks.map((br) => (
                    <div key={br.id} className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl text-xs">
                      <span>
                        {new Date(br.start_at).toLocaleString("en-IN")} →{" "}
                        {new Date(br.end_at).toLocaleString("en-IN")} ({br.reason})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteStaffBreak(br.id);
                          setStaffBreaks(await api.getStaffBreaks(selectedStaffForSchedule.id));
                        }}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: CUSTOMER CRM */}
      {tab === "crm" && (
        <div className="space-y-4">
          {customers.map((c) => (
            <div key={c.id} className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-editorial text-xl text-[#1C1917]">{c.name}</h3>
                    {c.is_repeat_client && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-[#9A7B56]/15 text-[#9A7B56] font-semibold">
                        Repeat Client
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {c.email} · {c.phone} · {c.total_visits} visits · {c.loyalty_points} pts
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={editingNotes[c.id] ?? c.internal_notes}
                  onChange={(e) => setEditingNotes((p) => ({ ...p, [c.id]: e.target.value }))}
                  placeholder="Private stylist & concierge notes..."
                  className="flex-1 rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleSaveNotes(c.id)}
                  className="px-6 py-2.5 rounded-full bg-[#1C1917] text-[#FAF8F5] text-xs uppercase tracking-wider cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: REVIEWS & ANALYTICS REPORTS */}
      {tab === "gallery" && gallerySubtab === "photos" && (
        <div className="space-y-8">
          {report && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-2xl text-[#1C1917]">Revenue by Category</h2>
                <div className="space-y-3">
                  {report.revenue_by_category.map((row) => (
                    <div key={row.category} className="flex items-center justify-between text-sm">
                      <span>
                        {row.category} ({row.bookings} bookings)
                      </span>
                      <span className="font-medium">{formatCurrency(row.revenue)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-2xl text-[#1C1917]">Appointment Status Breakdown</h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {Object.entries(report.status_breakdown).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] flex justify-between">
                      <span className="capitalize text-[#57534E]">{k}</span>
                      <span className="font-semibold text-[#1C1917]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-editorial text-2xl text-[#1C1917]">Photo Review & Gallery Moderation</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{rev.customer_name}</span>
                    <div className="flex items-center gap-1 text-[#9A7B56]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#9A7B56]" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#57534E]">“{rev.comment}”</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleModerateReview(rev, !rev.approved, rev.consent_gallery)}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                        rev.approved ? "bg-emerald-100 text-emerald-800" : "bg-[#1C1917] text-white"
                      }`}
                    >
                      {rev.approved ? "Approved (Click to Hide)" : "Approve Review"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateReview(rev, rev.approved, !rev.consent_gallery)}
                      className="px-4 py-1.5 rounded-full text-xs border border-[#E6DFD5] cursor-pointer"
                    >
                      Gallery: {rev.consent_gallery ? "Shown" : "Hidden"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
