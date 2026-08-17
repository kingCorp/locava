import { writeAudit } from "../../../../lib/audit";
import { clearSession, getSession, isSameOrigin } from "../../../../lib/auth";
import { apiSuccess, jsonError } from "../../../../lib/request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  const user = await getSession();
  if (user) await writeAudit({ request, action: "auth.logout", entityType: "user", entityId: user.id, actorUserId: user.id, actorEmail: user.email });
  await clearSession();
  return apiSuccess({ signedOut: true }, "You have been signed out.");
}
