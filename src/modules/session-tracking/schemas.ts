import { z } from "zod";

export const sessionTrackingTriggerSchema = z.enum([
  "sign_in",
  "sign_up",
  "oauth_callback",
  "capture_route",
]);

export const sessionTrackingItemSchema = z.object({
  browser: z.string().nullable(),
  capturedAt: z.date(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  deviceType: z.string().nullable(),
  lastSeenAt: z.date(),
  referrerDomain: z.string().nullable(),
  region: z.string().nullable(),
  sessionId: z.string(),
  timezone: z.string().nullable(),
  trigger: sessionTrackingTriggerSchema,
  userAgent: z.string().nullable(),
});

export const sessionTrackingListSchema = z.array(sessionTrackingItemSchema);

export const sessionTrackingListInputSchema = z.object({
  limit: z.number().int().min(1).max(100).default(25),
});

export const developerSessionActivityInputSchema = z.object({
  country: z.string().length(2).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(10).max(100).default(25),
  search: z.string().trim().max(200).default(""),
  trigger: sessionTrackingTriggerSchema.optional(),
});

export const developerSessionActivityItemSchema = z.object({
  browser: z.string().nullable(),
  capturedAt: z.date(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  deviceType: z.string().nullable(),
  email: z.string(),
  ipAddress: z.string().nullable(),
  lastSeenAt: z.date(),
  name: z.string(),
  referrerDomain: z.string().nullable(),
  region: z.string().nullable(),
  sessionId: z.string(),
  timezone: z.string().nullable(),
  trigger: sessionTrackingTriggerSchema,
  userAgent: z.string().nullable(),
  userId: z.string(),
});

export const developerSessionActivityPageSchema = z.object({
  countries: z.array(z.string()),
  items: z.array(developerSessionActivityItemSchema),
  overview: z.object({
    countries: z.number(),
    sessions: z.number(),
    users: z.number(),
  }),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const revokeDeveloperSessionInputSchema = z.object({
  sessionId: z.string().min(1).max(255),
});

export const revokeDeveloperSessionResultSchema = z.object({
  activityRemoved: z.boolean(),
  sessionId: z.string(),
  sessionRevoked: z.boolean(),
});

export type SessionTrackingTrigger = z.infer<
  typeof sessionTrackingTriggerSchema
>;