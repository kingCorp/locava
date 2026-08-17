import { and, count, desc, eq, getTableColumns, gt, gte, isNull, lte, sql } from "drizzle-orm";
import { db } from "../../../db";
import { reports } from "../../../db/schema";
import { writeAudit } from "../../../lib/audit";
import { getSession, isSameOrigin } from "../../../lib/auth";
import { apiPaginatedSuccess, apiSuccess, jsonError } from "../../../lib/request";
import { readJson, reportSchema } from "../../../lib/validation";

export const runtime = "nodejs";

function responseReport(report: typeof reports.$inferSelect, userId: string, distanceKm?: number | null) {
  return {
    id: report.id,
    title: report.title,
    description: report.description,
    latitude: report.latitude,
    longitude: report.longitude,
    locationLabel: report.locationLabel,
    createdAt: report.createdAt.toISOString(),
    expiresAt: report.expiresAt.toISOString(),
    distanceKm: distanceKm ?? undefined,
    isOwner: report.userId === userId,
    isExpired: report.expiresAt.getTime() <= Date.now(),
  };
}

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);

  const url = new URL(request.url);
  const latitude = Number(url.searchParams.get("latitude"));
  const longitude = Number(url.searchParams.get("longitude"));
  const radius = Math.min(50, Math.max(1, Number(url.searchParams.get("radius")) || 10));
  const page = Math.max(1, Math.floor(Number(url.searchParams.get("page")) || 1));
  const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || 20)));
  const mine = url.searchParams.get("mine") === "true";
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const conditions = mine
    ? [eq(reports.userId, user.id), isNull(reports.deletedAt)]
    : [gt(reports.expiresAt, new Date()), isNull(reports.deletedAt)];
  const distanceSql = hasCoordinates
    ? sql<number>`6371 * acos(least(1, greatest(-1, sin(radians(${latitude})) * sin(radians(${reports.latitude})) + cos(radians(${latitude})) * cos(radians(${reports.latitude})) * cos(radians(${reports.longitude}) - radians(${longitude})))))`
    : sql<number | null>`null`;

  if (hasCoordinates && !mine) {
    const latDelta = radius / 111;
    const lonDelta = radius / Math.max(30, 111 * Math.cos(latitude * Math.PI / 180));
    conditions.push(gte(reports.latitude, latitude - latDelta), lte(reports.latitude, latitude + latDelta), gte(reports.longitude, longitude - lonDelta), lte(reports.longitude, longitude + lonDelta), lte(distanceSql, radius));
  }

  const where = and(...conditions);
  const [rows, totalResult] = await Promise.all([
    db.select({ ...getTableColumns(reports), distanceKm: distanceSql }).from(reports).where(where).orderBy(desc(reports.createdAt)).limit(limit).offset((page - 1) * limit),
    db.select({ value: count() }).from(reports).where(where),
  ]);
  const results = rows.map(({ distanceKm, ...report }) => responseReport(report, user.id, distanceKm));

  return apiPaginatedSuccess({ reports: results }, { page, limit, total: totalResult[0].value }, "Report locations retrieved.");
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const parsed = reportSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Please complete every field with a valid location.", 400);

  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const [daily] = await db.select({ value: count() }).from(reports).where(and(eq(reports.userId, user.id), gte(reports.createdAt, dayStart)));
  if (daily.value >= 5) return jsonError("You’ve reached today’s limit of 5 updates.", 429);

  const [report] = await db.insert(reports).values({ ...parsed.data, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60_000) }).returning();
  await writeAudit({ request, action: "report.created", entityType: "report", entityId: report.id, actorUserId: user.id, actorEmail: user.email, metadata: { locationLabel: report.locationLabel } });
  return apiSuccess({ report: responseReport(report, user.id, 0) }, "Report location created.", 201);
}
