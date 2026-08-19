import { getSession, isSameOrigin } from "../../../../lib/auth";
import { apiSuccess, jsonError } from "../../../../lib/request";
import { readJson, userLocationSchema } from "../../../../lib/validation";

type GeocodingResponse = {
  status?: string;
  results?: Array<{ formatted_address?: string }>;
};

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  if (!await getSession()) return jsonError("Authentication required.", 401);

  const parsed = userLocationSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Invalid coordinates.", 400);
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return jsonError("Address lookup is not configured yet.", 503);

  const { latitude, longitude } = parsed.data;
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("latlng", `${latitude},${longitude}`);
  url.searchParams.set("language", "en");
  url.searchParams.set("region", "ng");
  url.searchParams.set("key", apiKey);

  const googleResponse = await fetch(url, { cache: "no-store" });
  if (!googleResponse.ok) return jsonError("Could not look up your current address.", 502);
  const result = await googleResponse.json() as GeocodingResponse;
  const address = result.results?.find((item) => item.formatted_address)?.formatted_address?.trim();
  if (result.status !== "OK" || !address) return jsonError("No address was found for your current location.", 422);

  return apiSuccess({ address: address.slice(0, 120) }, "Current address retrieved.");
}
