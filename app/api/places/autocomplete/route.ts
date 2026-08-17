import { getSession, isSameOrigin } from "../../../../lib/auth";
import { apiSuccess, jsonError } from "../../../../lib/request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  if (!await getSession()) return jsonError("Authentication required.", 401);
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return jsonError("Location suggestions are not configured yet.", 503);

  const payload = await request.json() as { input?: string; sessionToken?: string; latitude?: number; longitude?: number };
  const input = payload.input?.trim() ?? "";
  if (input.length < 2 || input.length > 120) return apiSuccess({ suggestions: [] }, "No location suggestions requested.");

  const body: Record<string, unknown> = { input, sessionToken: payload.sessionToken, includedRegionCodes: ["ng"] };
  if (Number.isFinite(payload.latitude) && Number.isFinite(payload.longitude)) {
    body.locationBias = { circle: { center: { latitude: payload.latitude, longitude: payload.longitude }, radius: 50_000 } };
  }

  const googleResponse = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text",
    },
    body: JSON.stringify(body),
  });
  if (!googleResponse.ok) return jsonError("Google location suggestions are temporarily unavailable.", 502);

  const data = await googleResponse.json() as { suggestions?: Array<{ placePrediction?: { placeId?: string; text?: { text?: string }; structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } } } }> };
  const suggestions = (data.suggestions ?? []).flatMap(({ placePrediction }) => {
    if (!placePrediction?.placeId || !placePrediction.text?.text) return [];
    return [{ placeId: placePrediction.placeId, text: placePrediction.text.text, mainText: placePrediction.structuredFormat?.mainText?.text ?? placePrediction.text.text, secondaryText: placePrediction.structuredFormat?.secondaryText?.text ?? "" }];
  });
  return apiSuccess({ suggestions }, "Location suggestions retrieved.");
}
