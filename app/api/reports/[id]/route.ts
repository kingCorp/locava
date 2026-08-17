import { writeAudit } from "../../../../lib/audit";
import { getSession, isSameOrigin } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { apiSuccess, jsonError } from "../../../../lib/request";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const { id } = await context.params;
  if (!validId(id)) return jsonError("Invalid report ID.", 400);

  const report = await prisma.report.findFirst({ where: { id, deletedAt: null } });
  const oneHourAgo = new Date(Date.now() - 60 * 60_000);
  if (!report || (report.createdAt < oneHourAgo && report.userId !== user.id)) return jsonError("Report not found.", 404);
  return apiSuccess({ report: { id: report.id, title: report.title, description: report.description, latitude: report.latitude, longitude: report.longitude, locationLabel: report.locationLabel, createdAt: report.createdAt.toISOString(), expiresAt: report.expiresAt.toISOString(), isOwner: report.userId === user.id, isExpired: report.expiresAt <= new Date() } }, "Report location retrieved.");
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const { id } = await context.params;
  if (!validId(id)) return jsonError("Invalid report ID.", 400);

  const deleted = await prisma.report.updateMany({ where: { id, userId: user.id, deletedAt: null }, data: { deletedAt: new Date() } });
  if (!deleted.count) return jsonError("Report not found or not owned by you.", 404);
  await writeAudit({ request, action: "report.deleted", entityType: "report", entityId: id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ deleted: true, reportId: id }, "Report location deleted.");
}
