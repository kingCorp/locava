import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "../../../../db";
import { otpCodes, users } from "../../../../db/schema";
import { writeAudit } from "../../../../lib/audit";
import { createSession, isSameOrigin } from "../../../../lib/auth";
import { otpMatches } from "../../../../lib/otp";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { emailSchema, otpSchema, readJson } from "../../../../lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const payload = await readJson(request) as { email?: unknown; code?: unknown } | null;
  const emailResult = emailSchema.safeParse(payload?.email);
  const codeResult = otpSchema.safeParse(payload?.code);
  if (!emailResult.success || !codeResult.success) return jsonError("Enter the six-digit code sent to your email.", 400);
  const email = emailResult.data;

  const [otp] = await db.select().from(otpCodes).where(and(eq(otpCodes.email, email), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date()))).orderBy(desc(otpCodes.createdAt)).limit(1);
  if (!otp || otp.attempts >= 5) return jsonError("That code is invalid or has expired.", 401);

  if (!otpMatches(email, codeResult.data, otp.codeHash)) {
    await db.update(otpCodes).set({ attempts: sql`${otpCodes.attempts} + 1`, consumedAt: otp.attempts >= 4 ? new Date() : null }).where(eq(otpCodes.id, otp.id));
    await writeAudit({ request, action: "auth.otp_failed", entityType: "otp", entityId: otp.id, actorEmail: email, metadata: { reason: "invalid_code" } });
    return jsonError("That code is invalid or has expired.", 401);
  }

  const user = await db.transaction(async (tx) => {
    const consumed = await tx.update(otpCodes).set({ consumedAt: new Date() }).where(and(eq(otpCodes.id, otp.id), isNull(otpCodes.consumedAt))).returning({ id: otpCodes.id });
    if (!consumed.length) throw new Error("OTP already used");
    const [verifiedUser] = await tx.insert(users).values({ email, emailVerifiedAt: new Date() }).onConflictDoUpdate({ target: users.email, set: { emailVerifiedAt: new Date(), updatedAt: new Date() } }).returning({ id: users.id, email: users.email });
    return verifiedUser;
  });

  await createSession(user);
  await writeAudit({ request, action: "auth.login", entityType: "user", entityId: user.id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ user }, "Email verified. You are now signed in.");
}
