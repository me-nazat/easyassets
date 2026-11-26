import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import {
  getUserSessionsAndActivity,
  revokeOtherUserSessions,
  revokeSingleSession,
} from "@/services/auth.service";

const deleteSessionsSchema = z.object({
  id: z.number().int().positive().optional(),
  revokeOthers: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const data = await getUserSessionsAndActivity(ctx.user.id, ctx.sessionId);
    return apiSuccess(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, deleteSessionsSchema);

    if (body.revokeOthers) {
      await revokeOtherUserSessions(
        ctx.user.id,
        ctx.sessionId,
        ctx.user.email,
        meta.ipAddress,
        meta.userAgent
      );
      return apiSuccess({ revokedOthers: true });
    }

    if (body.id) {
      await revokeSingleSession(
        ctx.user.id,
        body.id,
        ctx.user.email,
        meta.ipAddress,
        meta.userAgent
      );
      return apiSuccess({ revokedId: body.id });
    }

    return apiSuccess({ noop: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
