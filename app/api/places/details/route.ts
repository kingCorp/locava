import { getSession, isSameOrigin } from "../../../../lib/auth";
import { apiSuccess, jsonError } from "../../../../lib/request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  if (!await getSession()) return jsonError("Authentication required.", 401);
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return jsonError("Location lookup is not configured yet.", 503);

  const { placeId, sessionToken } = await request.json() as { placeId?: string; sessionToken?: string };
  if (!placeId || !/^[A-Za-z0-9_-]+$/.test(placeId)) return jsonError("Invalid location selection.", 400);

  const url = new URL(`https://places.googleapis.com/v1/places/${placeId}`);
  if (sessionToken) url.searchParams.set("sessionToken", sessionToken);
  const googleResponse = await fetch(url, { headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": "id,displayName,formattedAddress,location" } });
  if (!googleResponse.ok) return jsonError("Could not retrieve that location.", 502);

  const place = await googleResponse.json() as { displayName?: { text?: string }; formattedAddress?: string; location?: { latitude?: number; longitude?: number } };
  if (!Number.isFinite(place.location?.latitude) || !Number.isFinite(place.location?.longitude)) return jsonError("This place does not have a usable map location.", 422);
  return apiSuccess({ place: { label: place.formattedAddress ?? place.displayName?.text ?? "Selected location", latitude: place.location?.latitude, longitude: place.location?.longitude } }, "Location details retrieved.");
}
