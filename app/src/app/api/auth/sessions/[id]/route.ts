import { type NextRequest } from "next/server";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { revokeSingleSession } from "@/services/auth.service";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const { id } = await context.params;
    const sessionId = Number(id);
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return apiError(400, "INVALID_SESSION_ID", "Invalid session identifier.");
    }

    await revokeSingleSession(
      ctx.user.id,
      sessionId,
      ctx.user.email,
      meta.ipAddress,
      meta.userAgent
    );
    return apiSuccess({ revoked: true, id: sessionId });
  } catch (err) {
    return handleRouteError(err);
  }
}
