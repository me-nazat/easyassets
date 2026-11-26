import { type NextRequest } from "next/server";
import { authenticateRequest } from "@/lib/auth";
import { apiSuccess } from "@/lib/api-errors";
import { toPublicUser } from "@/services/auth.service";

export async function GET(req: NextRequest) {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    return apiSuccess({ user: null });
  }
  return apiSuccess({ user: toPublicUser(ctx.user), sessionId: ctx.sessionId });
}
