import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { buildDashboardSummary } from "@/services/dashboard.service";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const url = new URL(req.url);
    const period = url.searchParams.get("period") || "this_month";
    const month = url.searchParams.get("month") || undefined;
    const startDate = url.searchParams.get("startDate") || undefined;
    const endDate = url.searchParams.get("endDate") || undefined;
    const currency = url.searchParams.get("currency") || ctx.user.currency || "BDT";
    const summary = await buildDashboardSummary(
      ctx.user.id,
      currency,
      period,
      month,
      startDate,
      endDate
    );
    return apiSuccess(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}
