import { and, count, desc, eq, gt } from "drizzle-orm";
import { db } from "../../../../db";
import { otpCodes, users } from "../../../../db/schema";
import { writeAudit } from "../../../../lib/audit";
import { isSameOrigin } from "../../../../lib/auth";
import { sendOtpEmail } from "../../../../lib/email";
import { createOtp, hashOtp } from "../../../../lib/otp";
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

  const [recent, latest, existingUser] = await Promise.all([
    db.select({ value: count() }).from(otpCodes).where(and(eq(otpCodes.email, email), gt(otpCodes.createdAt, tenMinutesAgo))),
    db.select({ createdAt: otpCodes.createdAt }).from(otpCodes).where(eq(otpCodes.email, email)).orderBy(desc(otpCodes.createdAt)).limit(1),
    db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1),
  ]);
  if (recent[0].value >= 3) return jsonError("Too many sign-in attempts. Try again in ten minutes.", 429);
  if (latest[0]?.createdAt && latest[0].createdAt > oneMinuteAgo) return jsonError("Please wait one minute before requesting another code.", 429);

  const code = createOtp();
  const [record] = await db.insert(otpCodes).values({ email, codeHash: hashOtp(email, code), expiresAt: new Date(now.getTime() + 10 * 60_000) }).returning({ id: otpCodes.id });
  try {
    await sendOtpEmail(email, code);
    await writeAudit({ request, action: "auth.otp_requested", entityType: "otp", entityId: record.id, actorEmail: email });
    return apiSuccess({ requiresOtp: true, isNewUser: existingUser.length === 0, expiresInSeconds: 600 }, existingUser.length ? "Welcome back. We sent a sign-in code to your email." : "We sent a verification code to your email.");
  } catch {
    await db.delete(otpCodes).where(eq(otpCodes.id, record.id));
    return jsonError("We could not send the code. Please try again.", 502);
  }
}
