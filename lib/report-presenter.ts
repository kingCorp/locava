import type { Report as DatabaseReport } from "../generated/prisma/client";
import type { Report } from "../app/locava/types";

export function presentReport(report: DatabaseReport, userId: string, distanceKm?: number): Report {
  return {
    id: report.id,
    title: report.title,
    description: report.description,
    latitude: report.latitude,
    longitude: report.longitude,
    locationLabel: report.locationLabel,
    createdAt: report.createdAt.toISOString(),
    expiresAt: report.expiresAt.toISOString(),
    distanceKm,
    isOwner: report.userId === userId,
    isExpired: report.expiresAt.getTime() <= Date.now(),
  };
}
