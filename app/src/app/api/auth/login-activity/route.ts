import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { getUserSessionsAndActivity } from "@/services/auth.service";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const { activity } = await getUserSessionsAndActivity(ctx.user.id, ctx.sessionId);
    return apiSuccess({ activity });
  } catch (err) {
    return handleRouteError(err);
  }
}
