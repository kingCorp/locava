import { getSession } from "../../../../lib/auth";
import { apiSuccess, jsonError } from "../../../../lib/request";

export async function GET() {
  const user = await getSession();
  if (!user) return jsonError("Authentication required.", 401);
  return apiSuccess({ user }, "Authenticated user retrieved.");
}
