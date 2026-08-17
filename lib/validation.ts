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

export async function readJson(request: Request) {
  try { return await request.json() as unknown; } catch { return null; }
}
