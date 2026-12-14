import type {
  AnalyticsReport,
  AuthResponse,
  AvailableSlot,
  Booking,
  CancellationPolicy,
  ConsultationQuizPayload,
  ConsultationQuizResponse,
  CustomerCRM,
  DayAvailabilitySummary,
  GiftCard,
  LoyaltySummary,
  PaymentInfo,
  PaymentOrder,
  Review,
  SalonSettings,
  Service,
  ServiceDetail,
  StaffBreak,
  StaffMember,
  User,
  VideoGalleryItem,
  VideoGalleryPage,
} from "./types";

export interface ApiClientConfig {
  baseUrl?: string;
  getToken: () => string | null | Promise<string | null>;
}

type VideoGalleryUploadFields = {
  title: string;
  description: string;
  category: string;
  source_type: "upload" | "youtube" | "instagram";
  video_url: string;
  status: "published" | "draft";
  featured: boolean;
  display_order: number;
  duration_seconds: number | null;
  video_file?: File | null;
  thumbnail_file?: File | null;
};

export function createSalonApiClient(config: ApiClientConfig) {
  const baseUrl = (config.baseUrl || "").replace(/\/$/, "");

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = await config.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const errBody = await response.json();
        if (typeof errBody.detail === "string") {
          message = errBody.detail;
        } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
          message = errBody.detail[0].msg;
        }
      } catch {
        // ignore non-JSON errors
      }
      throw new Error(message);
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return response.json() as Promise<T>;
  }

  const uploadVideoGallery = (
    fields: VideoGalleryUploadFields,
    onProgress: (progress: number) => void,
    videoId?: number
  ) =>
    new Promise<VideoGalleryItem>((resolve, reject) => {
      const formData = new FormData();
      formData.append("title", fields.title);
      formData.append("description", fields.description);
      formData.append("category", fields.category);
      formData.append("source_type", fields.source_type);
      formData.append("video_url", fields.video_url);
      formData.append("status", fields.status);
      formData.append("featured", String(fields.featured));
      formData.append("display_order", String(fields.display_order));
      if (fields.duration_seconds !== null) {
        formData.append("duration_seconds", String(fields.duration_seconds));
      }
      if (fields.video_file) formData.append("video_file", fields.video_file);
      if (fields.thumbnail_file) formData.append("thumbnail_file", fields.thumbnail_file);

      const xhr = new XMLHttpRequest();
      xhr.open(videoId ? "PATCH" : "POST", `${baseUrl}/api/admin/videos${videoId ? `/${videoId}` : ""}`);
      Promise.resolve(config.getToken()).then((token) => {
        if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
        };
        xhr.onerror = () => reject(new Error("Video upload failed. Check your connection and try again."));
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText) as VideoGalleryItem);
            } catch {
              reject(new Error("The server returned an invalid video response."));
            }
            return;
          }
          let message = `Request failed (${xhr.status})`;
          try {
            const error = JSON.parse(xhr.responseText);
            if (typeof error.detail === "string") message = error.detail;
            else if (Array.isArray(error.detail) && error.detail[0]?.msg) message = error.detail[0].msg;
          } catch {
            // Keep the HTTP status message when the server response is not JSON.
          }
          reject(new Error(message));
        };
        xhr.send(formData);
      }).catch(reject);
    });

  return {
    baseUrl,
    // Auth
    register: (body: {
      name: string;
      phone: string;
      password: string;
      email?: string;
      marketing_consent?: boolean;
    }) => request<AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
    login: (body: { email?: string; phone?: string; password: string }) =>
      request<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
    me: () => request<User>("/api/auth/me"),

    // Public Catalog & Availability
    getServices: (category?: string, activeOnly = true, gender?: string) => {
      const params = new URLSearchParams();
      if (category && category !== "All") params.set("category", category);
      if (gender && gender !== "all") params.set("gender", gender);
      params.set("active_only", String(activeOnly));
      return request<Service[]>(`/api/services?${params.toString()}`);
    },
    getServiceDetail: (id: number) => request<ServiceDetail>(`/api/services/${id}`),
    getStaff: (activeOnly = true, gender?: string) => {
      const params = new URLSearchParams({ active_only: String(activeOnly) });
      if (gender && gender !== "all") params.set("gender", gender);
      return request<StaffMember[]>(`/api/staff?${params.toString()}`);
    },
    getAvailableSlots: (date: string, serviceIds: number[], staffId: number | null) => {
      const params = new URLSearchParams({
        date,
        service_ids: serviceIds.join(","),
      });
      if (staffId !== null) params.set("staff_id", String(staffId));
      return request<AvailableSlot[]>(`/api/availability/slots?${params.toString()}`);
    },
    getCalendarAvailability: (
      year: number,
      month: number,
      serviceIds: number[],
      staffId: number | null
    ) => {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
        service_ids: serviceIds.join(","),
      });
      if (staffId !== null) params.set("staff_id", String(staffId));
      return request<DayAvailabilitySummary[]>(`/api/availability/calendar?${params.toString()}`);
    },
    getCancellationPolicy: () => request<CancellationPolicy>("/api/policies/cancellation"),
    getPublicReviews: (galleryOnly = false, category?: string) => {
      const params = new URLSearchParams({ gallery_only: String(galleryOnly) });
      if (category && category !== "All") params.set("category", category);
      return request<Review[]>(`/api/reviews?${params.toString()}`);
    },
    getPublicVideos: (category?: string, offset = 0, limit = 12) => {
      const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
      if (category && category !== "All Videos") params.set("category", category);
      return request<VideoGalleryPage>(`/api/videos?${params.toString()}`);
    },
    getAdminVideos: () => request<VideoGalleryItem[]>("/api/admin/videos"),
    uploadVideoGalleryItem: (fields: VideoGalleryUploadFields, onProgress: (progress: number) => void) =>
      uploadVideoGallery(fields, onProgress),
    updateVideoGalleryItem: (
      id: number,
      fields: VideoGalleryUploadFields,
      onProgress: (progress: number) => void
    ) => uploadVideoGallery(fields, onProgress, id),
    deleteVideoGalleryItem: (id: number) =>
      request<void>(`/api/admin/videos/${id}`, { method: "DELETE" }),
    resolveMediaUrl: (path: string) => (path.startsWith("/") ? `${baseUrl}${path}` : path),

    // Consultation Quiz
    submitQuiz: (payload: ConsultationQuizPayload) =>
      request<ConsultationQuizResponse>("/api/consultation/quiz", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    getMyQuiz: () => request<ConsultationQuizResponse>("/api/consultation/quiz"),

    // Bookings & Payments
    createBooking: (payload: {
      service_ids: number[];
      staff_id: number | null;
      start_at: string;
      customer_name: string;
      customer_phone: string;
      customer_email: string;
      consultation_notes: string;
      consultation_quiz: ConsultationQuizPayload | null;
      reminder_consent: boolean;
      marketing_consent: boolean;
      gift_card_code: string | null;
      pay_now: boolean;
    }) => request<Booking>("/api/bookings", { method: "POST", body: JSON.stringify(payload) }),
    createPaymentOrder: (appointmentId: number) =>
      request<PaymentOrder>("/api/payments/order", {
        method: "POST",
        body: JSON.stringify({ appointment_id: appointmentId }),
      }),
    verifyRazorpayPayment: (payload: {
      appointment_id: number;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) =>
      request<PaymentInfo>("/api/payments/verify", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    getMyBookings: () => request<Booking[]>("/api/bookings/me"),
    getBookingByRef: (ref: string) => request<Booking>(`/api/bookings/ref/${encodeURIComponent(ref)}`),
    getIcsUrl: (appointmentId: number) => `${baseUrl}/api/bookings/${appointmentId}/ics`,
    rescheduleBooking: (id: number, start_at: string, staff_id?: number | null) =>
      request<Booking>(`/api/bookings/${id}/reschedule`, {
        method: "PATCH",
        body: JSON.stringify({ start_at, staff_id: staff_id ?? null }),
      }),
    updateBookingStatus: (id: number, status: Booking["status"]) =>
      request<Booking>(`/api/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),

    // Customer Portal
    getLoyalty: () => request<LoyaltySummary>("/api/portal/loyalty"),
    redeemLoyalty: (points: number, reward_name: string) =>
      request<LoyaltySummary>("/api/portal/loyalty/redeem", {
        method: "POST",
        body: JSON.stringify({ points, reward_name }),
      }),
    getMyGiftCards: () => request<GiftCard[]>("/api/portal/gift-cards"),
    purchaseGiftCard: (recipient_email: string, amount: number) =>
      request<GiftCard>("/api/portal/gift-cards", {
        method: "POST",
        body: JSON.stringify({ recipient_email, amount }),
      }),
    checkGiftCardBalance: (code: string) =>
      request<{
        code: string;
        remaining_balance: string;
        initial_balance: string;
        expires_at: string;
        active: boolean;
      }>(`/api/portal/gift-cards/check/${encodeURIComponent(code)}`),
    submitReview: (payload: {
      appointment_id: number | null;
      rating: number;
      comment: string;
      consent_gallery: boolean;
    }) => request<Review>("/api/portal/reviews", { method: "POST", body: JSON.stringify(payload) }),

    // Admin & Staff
    getAdminReports: () => request<AnalyticsReport>("/api/admin/reports"),
    getAdminAppointments: (statusFilter = "all", staffId?: number | null) => {
      const params = new URLSearchParams({ status_filter: statusFilter });
      if (staffId) params.set("staff_id", String(staffId));
      return request<Booking[]>(`/api/admin/appointments?${params.toString()}`);
    },
    assignAppointmentSpecialist: (appointmentId: number, staffId: number) =>
      request<Booking>(`/api/admin/appointments/${appointmentId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ staff_id: staffId }),
      }),
    getSalonSettings: () => request<SalonSettings>("/api/admin/settings"),
    updateSalonSettings: (payload: Partial<SalonSettings>) =>
      request<SalonSettings>("/api/admin/settings", { method: "PATCH", body: JSON.stringify(payload) }),
    createService: (payload: Omit<Service, "id">) =>
      request<Service>("/api/admin/services", { method: "POST", body: JSON.stringify(payload) }),
    updateService: (id: number, payload: Partial<Omit<Service, "id">>) =>
      request<Service>(`/api/admin/services/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    deleteService: (id: number, hard = false) =>
      request<void>(`/api/admin/services/${id}?hard=${hard}`, { method: "DELETE" }),
    createStaff: (payload: {
      name: string;
      email?: string;
      password?: string;
      gender?: "female" | "male" | "unisex";
      bio: string;
      specialty: string;
      avatar_url: string;
      service_ids: number[];
      hours: { weekday: number; start_time: string; end_time: string }[];
    }) => request<StaffMember>("/api/admin/staff", { method: "POST", body: JSON.stringify(payload) }),
    updateStaff: (
      id: number,
      payload: {
        name?: string;
        gender?: "female" | "male" | "unisex";
        bio?: string;
        specialty?: string;
        active?: boolean;
        service_ids?: number[];
      }
    ) => request<StaffMember>(`/api/admin/staff/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    setStaffHours: (id: number, hours: { weekday: number; start_time: string; end_time: string }[]) =>
      request(`/api/admin/staff/${id}/hours`, { method: "PUT", body: JSON.stringify(hours) }),
    getStaffBreaks: (id: number) => request<StaffBreak[]>(`/api/admin/staff/${id}/breaks`),
    addStaffBreak: (id: number, payload: { start_at: string; end_at: string; reason: string }) =>
      request<StaffBreak>(`/api/admin/staff/${id}/breaks`, { method: "POST", body: JSON.stringify(payload) }),
    deleteStaffBreak: (breakId: number) =>
      request<void>(`/api/admin/staff/breaks/${breakId}`, { method: "DELETE" }),
    getCustomersCRM: () => request<CustomerCRM[]>("/api/admin/customers"),
    updateCustomerNotes: (customerId: number, internal_notes: string) =>
      request<CustomerCRM>(`/api/admin/customers/${customerId}/notes`, {
        method: "PATCH",
        body: JSON.stringify({ internal_notes }),
      }),
    adjustCustomerLoyalty: (customer_id: number, points: number, reason: string) =>
      request("/api/admin/loyalty/adjust", {
        method: "POST",
        body: JSON.stringify({ customer_id, points, reason }),
      }),
    getAdminReviews: () => request<Review[]>("/api/admin/reviews"),
    moderateReview: (reviewId: number, approved: boolean, consent_gallery?: boolean) =>
      request<Review>(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        body: JSON.stringify({ approved, consent_gallery }),
      }),
  };
}
