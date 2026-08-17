import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const otpSchema = z.string().trim().regex(/^\d{6}$/);

export const reportSchema = z.object({
  title: z.string().trim().min(3).max(70),
  description: z.string().trim().max(300).default(""),
  locationLabel: z.string().trim().min(2).max(120),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});

export const userLocationSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  radiusKm: z.number().finite().min(1).max(50).optional(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url().max(2048),
  expirationTime: z.number().positive().nullable().optional(),
  keys: z.object({ p256dh: z.string().min(20).max(500), auth: z.string().min(8).max(200) }),
});

export const notificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
}).refine((value) => value.emailEnabled !== undefined || value.pushEnabled !== undefined);

export async function readJson(request: Request) {
  try { return await request.json() as unknown; } catch { return null; }
}
