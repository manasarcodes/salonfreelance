import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const phoneLoginSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length >= 6, "Please enter a valid phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  phone: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length >= 6, "Please enter a valid phone number"),
  email: z.string().email("Please enter a valid email address").optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  marketing_consent: z.boolean().default(false),
});

export const bookingCustomerSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  customer_phone: z.string().trim().min(6, "Valid mobile/WhatsApp number is required"),
  customer_email: z.string().email("Valid email address is required"),
  consultation_notes: z.string().optional().default(""),
  reminder_consent: z.boolean().default(true),
  marketing_consent: z.boolean().default(false),
});

export const consultationQuizSchema = z.object({
  hair_type: z.string().default(""),
  skin_type: z.string().default(""),
  desired_look: z.string().default(""),
  concerns: z.array(z.string()).default([]),
  preferred_categories: z.array(z.string()).default([]),
  notes: z.string().default(""),
});

export const giftCardPurchaseSchema = z.object({
  recipient_email: z.string().email("Recipient email is required"),
  amount: z.number().min(250, "Minimum voucher value is ₹250").max(50000),
});

export const reviewCreateSchema = z.object({
  appointment_id: z.number().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Please share at least a brief sentence"),
  consent_gallery: z.boolean().default(false),
});
