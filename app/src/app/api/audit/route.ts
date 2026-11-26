import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { listAuditLogsForUser } from "@/repositories/audit.repo";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const logs = await listAuditLogsForUser(ctx.user.id, 60);
    return apiSuccess({ logs });
  } catch (err) {
    return handleRouteError(err);
  }
}
