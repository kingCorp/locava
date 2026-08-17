import { writeAudit } from "../../../../lib/audit";
import { getSession, isSameOrigin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { notificationPreferencesSchema, readJson } from "../../../../lib/validation";

export async function GET() {
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const preferences = await prisma.user.findUnique({
    where: { id: user.id },
    select: { emailNotifications: true, pushNotifications: true, notificationRadiusKm: true },
  });
  if (!preferences) return jsonError("User not found.", 404);
  return apiSuccess({
    emailEnabled: preferences.emailNotifications,
    pushEnabled: preferences.pushNotifications,
    radiusKm: preferences.notificationRadiusKm,
  }, "Notification preferences retrieved.");
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const parsed = notificationPreferencesSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Invalid notification preferences.", 400);

  const preferences = await prisma.$transaction(async (transaction) => {
    if (parsed.data.pushEnabled === false) {
      await transaction.pushSubscription.deleteMany({ where: { userId: user.id } });
    }
    return transaction.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.emailEnabled !== undefined ? { emailNotifications: parsed.data.emailEnabled } : {}),
        ...(parsed.data.pushEnabled !== undefined ? { pushNotifications: parsed.data.pushEnabled } : {}),
      },
      select: { emailNotifications: true, pushNotifications: true },
    });
  });
  await writeAudit({
    request,
    action: "notifications.preferences_updated",
    entityType: "user",
    entityId: user.id,
    actorUserId: user.id,
    actorEmail: user.email,
    metadata: parsed.data,
  });
  return apiSuccess({ emailEnabled: preferences.emailNotifications, pushEnabled: preferences.pushNotifications }, "Notification preferences updated.");
}
