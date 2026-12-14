export interface User {
  id: number;
  name: string;
  email: string;
  role: "customer" | "staff" | "admin";
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Service {
  id: number;
  name: string;
  category: string;
  gender?: "women" | "men" | "unisex" | string;
  description: string;
  price: string | number;
  duration_minutes: number;
  image_url: string;
  active: boolean;
}

export interface StaffBrief {
  id: number;
  name: string;
  gender?: "female" | "male" | "unisex" | string;
  specialty: string;
  avatar_url: string;
  active: boolean;
}

export interface ServiceDetail extends Service {
  stylists: StaffBrief[];
}

export interface StaffHour {
  id: number;
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface StaffMember {
  id: number;
  user_id: number | null;
  name: string;
  gender?: "female" | "male" | "unisex" | string;
  bio: string;
  specialty: string;
  avatar_url: string;
  active: boolean;
  service_ids: number[];
  hours: StaffHour[];
}

export interface StaffBreak {
  id: number;
  staff_id: number;
  start_at: string;
  end_at: string;
  reason: string;
}

export interface AvailableSlot {
  start_at: string;
  end_at: string;
  staff_id: number;
  staff_name: string;
  label: string;
}

export interface DayAvailabilitySummary {
  date: string;
  has_slots: boolean;
  slot_count: number;
}

export interface ConsultationQuizPayload {
  hair_type: string;
  skin_type: string;
  desired_look: string;
  concerns: string[];
  preferred_categories: string[];
  notes: string;
}

export interface ConsultationQuizResponse extends ConsultationQuizPayload {
  recommended_services: Service[];
}

export interface PaymentInfo {
  id: number;
  appointment_id: number;
  amount: string;
  status: "pending" | "paid" | "refunded" | "failed";
  provider_reference: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  created_at: string;
}

export interface PaymentOrder {
  appointment_id: number;
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
}

export interface Booking {
  id: number;
  booking_ref: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  staff_id: number;
  staff_name: string;
  service_id: number;
  service_name: string;
  service_names: string[];
  start_at: string;
  end_at: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  total_price: string;
  consultation_notes: string;
  reminder_consent: boolean;
  created_at: string;
  payment: PaymentInfo | null;
}

export interface Review {
  id: number;
  customer_id: number;
  customer_name: string;
  appointment_id: number | null;
  rating: number;
  comment: string;
  approved: boolean;
  consent_gallery: boolean;
  before_image_url: string;
  after_image_url: string;
  service_category: string;
  created_at: string;
}

export type VideoSourceType = "upload" | "youtube" | "instagram";
export type VideoStatus = "published" | "draft";

export interface VideoGalleryItem {
  id: number;
  title: string;
  description: string;
  category: string;
  source_type: VideoSourceType;
  video_url: string;
  thumbnail_url: string;
  status: VideoStatus;
  featured: boolean;
  display_order: number;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}

export interface VideoGalleryPage {
  items: VideoGalleryItem[];
  total: number;
  offset: number;
  limit: number;
}

export interface LoyaltyEntry {
  id: number;
  points: number;
  transaction_type: "earned" | "redeemed" | "adjusted";
  reference_id: string;
  created_at: string;
}

export interface LoyaltySummary {
  total_points: number;
  tier: string;
  next_tier: string | null;
  points_to_next_tier: number;
  entries: LoyaltyEntry[];
}

export interface GiftCard {
  id: number;
  code: string;
  recipient_email: string;
  initial_balance: string;
  remaining_balance: string;
  expires_at: string;
  active: boolean;
  created_at: string;
}

export interface CancellationPolicy {
  id: number;
  min_hours_notice: number;
  fee_percentage: number;
  policy_text: string;
}

export interface SalonSettings {
  id: number;
  require_manual_approval: boolean;
  slot_interval_minutes: number;
  loyalty_points_per_100: number;
}

export interface AdminKPIs {
  today_appointments: number;
  total_customers: number;
  upcoming_bookings: number;
  monthly_revenue: string;
  cancellation_rate: number;
  pending_approvals: number;
}

export interface AnalyticsReport {
  kpis: AdminKPIs;
  revenue_by_category: { category: string; bookings: number; revenue: string }[];
  status_breakdown: Record<string, number>;
}

export interface CustomerCRM {
  id: number;
  user_id: number | null;
  name: string;
  email: string;
  phone: string;
  internal_notes: string;
  marketing_consent: boolean;
  consultation_profile: string;
  total_visits: number;
  is_repeat_client: boolean;
  loyalty_points: number;
  last_visit_at: string | null;
}
