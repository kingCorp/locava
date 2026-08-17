export async function POST(request: Request) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return Response.json({ error: "Location lookup is not configured yet." }, { status: 503 });

  const { placeId, sessionToken } = await request.json() as { placeId?: string; sessionToken?: string };
  if (!placeId || !/^[A-Za-z0-9_-]+$/.test(placeId)) return Response.json({ error: "Invalid location selection." }, { status: 400 });

  const url = new URL(`https://places.googleapis.com/v1/places/${placeId}`);
  if (sessionToken) url.searchParams.set("sessionToken", sessionToken);
  const googleResponse = await fetch(url, { headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": "id,displayName,formattedAddress,location" } });
  if (!googleResponse.ok) return Response.json({ error: "Could not retrieve that location." }, { status: 502 });

  const place = await googleResponse.json() as { displayName?: { text?: string }; formattedAddress?: string; location?: { latitude?: number; longitude?: number } };
  if (!Number.isFinite(place.location?.latitude) || !Number.isFinite(place.location?.longitude)) return Response.json({ error: "This place does not have a usable map location." }, { status: 422 });
  return Response.json({ place: { label: place.formattedAddress ?? place.displayName?.text ?? "Selected location", latitude: place.location?.latitude, longitude: place.location?.longitude } });
}
