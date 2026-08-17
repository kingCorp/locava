type Report = {
  id: number;
  phone: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
  createdAt: string;
  expiresAt: string;
  deletedAt: string | null;
};

const runtime = globalThis as typeof globalThis & { locavaReports?: Report[]; locavaNextId?: number };
const reports = runtime.locavaReports ??= [];
runtime.locavaNextId ??= 1;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (value: number) => value * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function validPhone(phone: string) { return /^\+?\d{7,15}$/.test(phone); }

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latitude = Number(url.searchParams.get("latitude"));
  const longitude = Number(url.searchParams.get("longitude"));
  const radius = Math.min(50, Math.max(1, Number(url.searchParams.get("radius")) || 10));
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);
  const now = Date.now();
  const active = reports
    .filter((report) => !report.deletedAt && new Date(report.expiresAt).getTime() > now)
    .map((report) => ({ ...report, distanceKm: hasCoordinates ? haversineKm(latitude, longitude, report.latitude, report.longitude) : undefined }))
    .filter((report) => report.distanceKm === undefined || report.distanceKm <= radius)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Response.json({ reports: active });
}

export async function POST(request: Request) {
  const payload = await request.json() as Record<string, unknown>;
  const phone = String(payload.phone ?? "").replace(/[^+\d]/g, "");
  const title = String(payload.title ?? "").trim();
  const description = String(payload.description ?? "").trim();
  const locationLabel = String(payload.locationLabel ?? "").trim();
  const latitude = Number(payload.latitude);
  const longitude = Number(payload.longitude);
  if (!validPhone(phone) || !title || !description || !locationLabel || title.length > 70 || description.length > 300 || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return Response.json({ error: "Please complete every field with a valid location." }, { status: 400 });
  }
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  if (reports.filter((report) => report.phone === phone && new Date(report.createdAt) >= dayStart).length >= 5) {
    return Response.json({ error: "You’ve reached today’s limit of 5 updates." }, { status: 429 });
  }
  const now = new Date();
  const id = runtime.locavaNextId ?? 1;
  runtime.locavaNextId = id + 1;
  const report: Report = { id, phone, title, description, latitude, longitude, locationLabel, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 3_600_000).toISOString(), deletedAt: null };
  reports.push(report);
  return Response.json({ report: { ...report, distanceKm: 0 } }, { status: 201 });
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  const { phone: rawPhone } = await request.json() as { phone?: string };
  const phone = String(rawPhone ?? "").replace(/[^+\d]/g, "");
  const report = reports.find((item) => item.id === id && item.phone === phone && !item.deletedAt);
  if (!report) return Response.json({ error: "Report not found or not owned by you" }, { status: 404 });
  report.deletedAt = new Date().toISOString();
  return Response.json({ ok: true });
}
