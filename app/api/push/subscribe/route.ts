import { writeAudit } from "../../../../lib/audit";
import { getSession, isSameOrigin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { pushSubscriptionSchema, readJson } from "../../../../lib/validation";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const parsed = pushSubscriptionSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Invalid push subscription.", 400);
  const subscription = parsed.data;

  await prisma.$transaction([
    prisma.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      create: {
        userId: user.id,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        expiresAt: subscription.expirationTime ? new Date(subscription.expirationTime) : null,
      },
      update: {
        userId: user.id,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        expiresAt: subscription.expirationTime ? new Date(subscription.expirationTime) : null,
        updatedAt: new Date(),
      },
    }),
    prisma.user.update({ where: { id: user.id }, data: { pushNotifications: true } }),
  ]);
  await writeAudit({ request, action: "push.subscribed", entityType: "user", entityId: user.id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ subscribed: true }, "Push notifications enabled.");
}
