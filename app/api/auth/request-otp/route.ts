import { writeAudit } from "../../../../lib/audit";
import { isSameOrigin } from "../../../../lib/auth";
import { sendOtpEmail } from "../../../../lib/email";
import { createOtp, hashOtp, OTP_TTL_MS, OTP_TTL_SECONDS } from "../../../../lib/otp";
import { prisma } from "../../../../lib/prisma";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { emailSchema, readJson } from "../../../../lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const parsed = emailSchema.safeParse((await readJson(request) as { email?: unknown } | null)?.email);
  if (!parsed.success) return jsonError("Enter a valid email address.", 400);
  const email = parsed.data;
  const now = new Date();
  const tenMinutesAgo = new Date(now.getTime() - 10 * 60_000);
  const oneMinuteAgo = new Date(now.getTime() - 60_000);

  const [recentCount, latest, existingUser] = await Promise.all([
    prisma.otpCode.count({ where: { email, createdAt: { gt: tenMinutesAgo } } }),
    prisma.otpCode.findFirst({ where: { email }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
  ]);
  if (recentCount >= 3) return jsonError("Too many sign-in attempts. Try again in ten minutes.", 429);
  if (latest?.createdAt && latest.createdAt > oneMinuteAgo) return jsonError("Please wait one minute before requesting another code.", 429);

  const code = createOtp();
  const record = await prisma.otpCode.create({ data: { email, codeHash: hashOtp(email, code), expiresAt: new Date(now.getTime() + OTP_TTL_MS) }, select: { id: true } });
  try {
    await sendOtpEmail(email, code);
    await writeAudit({ request, action: "auth.otp_requested", entityType: "otp", entityId: record.id, actorEmail: email });
    return apiSuccess({ requiresOtp: true, isNewUser: !existingUser, expiresInSeconds: OTP_TTL_SECONDS }, existingUser ? "Welcome back. We sent a sign-in code to your email." : "We sent a verification code to your email.");
  } catch {
    await prisma.otpCode.delete({ where: { id: record.id } });
    return jsonError("We could not send the code. Please try again.", 502);
  }
}
