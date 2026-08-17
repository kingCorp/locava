import type { Report } from "../../../generated/prisma/client";
import { after } from "next/server";
import { writeAudit } from "../../../lib/audit";
import { getSession, isSameOrigin } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { notifyNearbyUsers } from "../../../lib/notifications";
import { apiPaginatedSuccess, apiSuccess, jsonError } from "../../../lib/request";
import { readJson, reportSchema } from "../../../lib/validation";

export const runtime = "nodejs";

function responseReport(report: Report, userId: string, distanceKm?: number | null) {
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

function distanceInKm(latitude: number, longitude: number, report: Report) {
  const radians = (value: number) => value * Math.PI / 180;
  const deltaLatitude = radians(report.latitude - latitude);
  const deltaLongitude = radians(report.longitude - longitude);
  const a = Math.sin(deltaLatitude / 2) ** 2
    + Math.cos(radians(latitude)) * Math.cos(radians(report.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);

  const url = new URL(request.url);
  const latitude = Number(url.searchParams.get("latitude"));
  const longitude = Number(url.searchParams.get("longitude"));
  const radiusValue = url.searchParams.get("radius");
  const parsedRadius = radiusValue === null ? null : Number(radiusValue);
  const radius = parsedRadius !== null && Number.isFinite(parsedRadius)
    ? Math.min(50, Math.max(1, parsedRadius))
    : null;
  const page = Math.max(1, Math.floor(Number(url.searchParams.get("page")) || 1));
  const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || 20)));
  const mine = url.searchParams.get("mine") === "true";
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const oneHourAgo = new Date(Date.now() - 60 * 60_000);
  const where = mine
    ? { userId: user.id, deletedAt: null }
    : { createdAt: { gte: oneHourAgo }, deletedAt: null };

  if (hasCoordinates && radius !== null && !mine) {
    const latDelta = radius / 111;
    const lonDelta = radius / Math.max(30, 111 * Math.cos(latitude * Math.PI / 180));
    const candidates = await prisma.report.findMany({
      where: {
        ...where,
        latitude: { gte: latitude - latDelta, lte: latitude + latDelta },
        longitude: { gte: longitude - lonDelta, lte: longitude + lonDelta },
      },
      orderBy: { createdAt: "desc" },
    });
    const nearby = candidates
      .map((report) => ({ report, distanceKm: distanceInKm(latitude, longitude, report) }))
      .filter(({ distanceKm }) => distanceKm <= radius);
    const rows = nearby.slice((page - 1) * limit, page * limit);
    return apiPaginatedSuccess(
      { reports: rows.map(({ report, distanceKm }) => responseReport(report, user.id, distanceKm)) },
      { page, limit, total: nearby.length },
      "Report locations retrieved.",
    );
  }

  const [rows, total] = await Promise.all([
    prisma.report.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.report.count({ where }),
  ]);
  const results = rows.map((report) => responseReport(report, user.id));

  return apiPaginatedSuccess({ reports: results }, { page, limit, total }, "Report locations retrieved.");
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  const parsed = reportSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Please complete every field with a valid location.", 400);

  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const daily = await prisma.report.count({ where: { userId: user.id, createdAt: { gte: dayStart } } });
  if (daily >= 5) return jsonError("You’ve reached today’s limit of 5 updates.", 429);

  const report = await prisma.report.create({ data: { ...parsed.data, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60_000) } });
  await writeAudit({ request, action: "report.created", entityType: "report", entityId: report.id, actorUserId: user.id, actorEmail: user.email, metadata: { locationLabel: report.locationLabel } });
  const appUrl = new URL(request.url).origin;
  after(() => notifyNearbyUsers(report, appUrl));
  return apiSuccess({ report: responseReport(report, user.id, 0) }, "Report location created.", 201);
}
