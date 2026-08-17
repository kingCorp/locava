import { writeAudit } from "../../../../lib/audit";
import { getSession, isSameOrigin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { readJson, userLocationSchema } from "../../../../lib/validation";

export async function PUT(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const parsed = userLocationSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Invalid location coordinates.", 400);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      locationUpdatedAt: new Date(),
      ...(parsed.data.radiusKm ? { notificationRadiusKm: parsed.data.radiusKm } : {}),
    },
  });
  await writeAudit({ request, action: "user.location_updated", entityType: "user", entityId: user.id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ saved: true }, "Current location saved.");
}
