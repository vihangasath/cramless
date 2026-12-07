import { z } from "zod";
import { PlanDocumentSchema } from "./document";

export const PlanTierSchema = z.enum(["free", "pro"]);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const SubscriptionStatusSchema = z.enum([
  "inactive",
  "trialing",
  "active",
  "past_due",
  "canceled",
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  planTier: PlanTierSchema,
  subscriptionStatus: SubscriptionStatusSchema,
  billingCustomerId: z.string().nullable(),
  createdAt: z.string(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const RegisterInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your name.")
    .max(80, "Name is too long."),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});
export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const LoginInputSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Please enter your password.").max(128),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const UpdateAccountInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your name.")
    .max(80, "Name is too long."),
});

export const SettingsSnapshotSchema = z.object({
  theme: z.enum(["system", "light", "dark"]),
  palette: z.string(),
  readableFont: z.boolean(),
  sounds: z.boolean(),
});

export const DraftRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  date: z.string().nullable(),
  start: z.string().nullable(),
  end: z.string().nullable(),
  selected: z.boolean(),
  confidence: z.number(),
  issues: z.array(z.string()),
  programmes: z.array(z.object({ name: z.string(), count: z.number().nullable() })),
  elective: z.boolean(),
  source: z.enum(["extracted", "manual"]),
});

export const DraftSnapshotSchema = z.object({
  rows: z.array(DraftRowSchema),
  programme: z.string().nullable(),
  programmes: z.array(z.string()),
  periodLabel: z.string().nullable(),
  ambiguity: z.string().nullable(),
  warnings: z.array(z.string()),
});

export const ProfileSnapshotPayloadSchema = z.object({
  version: z.literal(1),
  draft: DraftSnapshotSchema,
  doc: PlanDocumentSchema.omit({ schemaVersion: true }).nullable(),
  settings: SettingsSnapshotSchema,
});
export type ProfileSnapshotPayload = z.infer<typeof ProfileSnapshotPayloadSchema>;
