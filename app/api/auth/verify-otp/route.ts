import { writeAudit } from "../../../../lib/audit";
import { createSession, isSameOrigin } from "../../../../lib/auth";
import { otpMatches } from "../../../../lib/otp";
import { prisma } from "../../../../lib/prisma";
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

  const otp = await prisma.otpCode.findFirst({
    where: { email, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.attempts >= 5) return jsonError("That code is invalid or has expired.", 401);

  if (!otpMatches(email, codeResult.data, otp.codeHash)) {
    await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 }, consumedAt: otp.attempts >= 4 ? new Date() : null } });
    await writeAudit({ request, action: "auth.otp_failed", entityType: "otp", entityId: otp.id, actorEmail: email, metadata: { reason: "invalid_code" } });
    return jsonError("That code is invalid or has expired.", 401);
  }

  const user = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const consumed = await tx.otpCode.updateMany({ where: { id: otp.id, consumedAt: null }, data: { consumedAt: now } });
    if (!consumed.count) throw new Error("OTP already used");
    return tx.user.upsert({
      where: { email },
      create: { email, emailVerifiedAt: now },
      update: { emailVerifiedAt: now, updatedAt: now },
      select: { id: true, email: true },
    });
  });

  await createSession(user);
  await writeAudit({ request, action: "auth.login", entityType: "user", entityId: user.id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ user }, "Email verified. You are now signed in.");
}
