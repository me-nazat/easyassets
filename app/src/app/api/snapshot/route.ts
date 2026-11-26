import crypto from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { toMonthKey } from "@/lib/dateUtils";
import {
  createFinancialSnapshotForUser,
  findSnapshotByToken,
} from "@/repositories/planning.repo";
import { buildDashboardSummary } from "@/services/dashboard.service";

const createSnapshotSchema = z.object({
  monthKey: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  maskNumbers: z.boolean().default(false),
  includeStats: z
    .array(z.enum(["netWorth", "income", "expense", "savingsRate", "healthScore"]))
    .default(["netWorth", "savingsRate", "healthScore", "income"]),
});

export async function GET(req: NextRequest) {
  try {
    const token = new URL(req.url).searchParams.get("token");
    if (!token) return apiError(400, "MISSING_TOKEN", "Snapshot token is required.");
    const row = await findSnapshotByToken(token);
    if (!row) return apiError(404, "NOT_FOUND", "Snapshot not found.");
    if (new Date(row.expiresAt).getTime() < Date.now()) {
      return apiError(410, "EXPIRED", "This shareable snapshot link has expired.");
    }
    return apiSuccess({
      snapshot: JSON.parse(row.payloadJson) as Record<string, unknown>,
      expiresAt: row.expiresAt,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    let parsedBody: z.infer<typeof createSnapshotSchema> = {
      maskNumbers: false,
      includeStats: ["netWorth", "savingsRate", "healthScore", "income"],
    };
    try {
      const json = (await req.json()) as unknown;
      const check = createSnapshotSchema.safeParse(json);
      if (check.success) parsedBody = check.data;
    } catch {
      // Allow empty POST body
    }

    const monthKey = parsedBody.monthKey ?? toMonthKey();
    const summary = await buildDashboardSummary(ctx.user.id, ctx.user.currency, "this_month", monthKey);
    const shareToken = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const payload = {
      monthKey,
      currency: summary.currency,
      maskNumbers: parsedBody.maskNumbers,
      includeStats: parsedBody.includeStats,
      netWorth: parsedBody.maskNumbers ? null : summary.netWorth,
      netWorthGrowthPct: summary.deltas.netWorthPct,
      income: parsedBody.maskNumbers ? null : summary.monthlyIncome,
      incomeDeltaPct: summary.deltas.incomePct,
      expense: parsedBody.maskNumbers ? null : summary.monthlyExpense,
      savingsRate: summary.savingsRate,
      healthScore: summary.healthScore,
      sparkline: summary.sparklines.netWorth,
      categoryBreakdown: summary.categoryBreakdown.slice(0, 5),
      generatedAt: new Date().toISOString(),
    };

    await createFinancialSnapshotForUser({
      userId: ctx.user.id,
      shareToken,
      payloadJson: JSON.stringify(payload),
      expiresAt,
    });

    return apiSuccess({ shareToken, expiresAt, snapshot: payload }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
