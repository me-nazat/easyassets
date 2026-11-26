import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess } from "@/lib/api-errors";
import { evaluateBudgetAlertsForUser } from "@/lib/alerts";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const alertsCreated = await evaluateBudgetAlertsForUser(ctx.user.id);
    return apiSuccess({
      checkedAt: new Date().toISOString(),
      status: "ok",
      alertsCreated,
    });
  } catch {
    return apiSuccess({
      checkedAt: new Date().toISOString(),
      status: "ok",
      alertsCreated: 0,
    });
  }
}
