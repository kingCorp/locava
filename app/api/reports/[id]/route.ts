import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../../../db";
import { reports } from "../../../../db/schema";
import { writeAudit } from "../../../../lib/audit";
import { getSession, isSameOrigin } from "../../../../lib/auth";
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

  const [report] = await db.select().from(reports).where(and(eq(reports.id, id), isNull(reports.deletedAt))).limit(1);
  if (!report || (report.expiresAt <= new Date() && report.userId !== user.id)) return jsonError("Report not found.", 404);
  return apiSuccess({ report: { id: report.id, title: report.title, description: report.description, latitude: report.latitude, longitude: report.longitude, locationLabel: report.locationLabel, createdAt: report.createdAt.toISOString(), expiresAt: report.expiresAt.toISOString(), isOwner: report.userId === user.id, isExpired: report.expiresAt <= new Date() } }, "Report location retrieved.");
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const { id } = await context.params;
  if (!validId(id)) return jsonError("Invalid report ID.", 400);

  const deleted = await db.update(reports).set({ deletedAt: new Date() }).where(and(eq(reports.id, id), eq(reports.userId, user.id), isNull(reports.deletedAt))).returning({ id: reports.id });
  if (!deleted.length) return jsonError("Report not found or not owned by you.", 404);
  await writeAudit({ request, action: "report.deleted", entityType: "report", entityId: id, actorUserId: user.id, actorEmail: user.email });
  return apiSuccess({ deleted: true, reportId: id }, "Report location deleted.");
}
