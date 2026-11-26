import { type NextRequest } from "next/server";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { toMinorUnits } from "@/lib/currency";
import { toMonthKey } from "@/lib/dateUtils";
import { budgetUpsertSchema, parseJsonBody } from "@/lib/validation";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  deleteBudgetForUser,
  listBudgetsForUser,
  unlockAchievementForUser,
  upsertBudgetForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const url = new URL(req.url);
    const mk = url.searchParams.get("month") || toMonthKey();
    const [yStr, mStr] = mk.split("-");
    const year = Number(yStr);
    const month = Number(mStr);

    const [budgets, txs] = await Promise.all([
      listBudgetsForUser(ctx.user.id, month, year),
      listTransactionsForUser(ctx.user.id, { startDate: `${mk}-01`, endDate: `${mk}-31` }),
    ]);

    const spentByCat = new Map<string, number>();
    for (const tx of txs) {
      if (tx.type === "expense") {
        spentByCat.set(tx.category, (spentByCat.get(tx.category) ?? 0) + tx.amountMajor);
      }
    }

    return apiSuccess({
      month: mk,
      budgets: budgets.map((b) => ({
        id: b.id,
        category: b.category,
        limit: b.limitMinor / 100,
        spent: Math.round((spentByCat.get(b.category) ?? 0) * 100) / 100,
        currency: b.currency,
        month: b.month,
        year: b.year,
        periodType: b.periodType,
        rolloverEnabled: b.rolloverEnabled === 1,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, budgetUpsertSchema);

    const saved = await upsertBudgetForUser({
      userId: ctx.user.id,
      category: body.category,
      limitMinor: toMinorUnits(body.limit),
      currency: body.currency,
      month: body.month,
      year: body.year,
      periodType: body.periodType,
      rolloverEnabled: body.rolloverEnabled ? 1 : 0,
    });

    await Promise.all([
      unlockAchievementForUser(ctx.user.id, "first_budget"),
      insertAuditLog({
        userId: ctx.user.id,
        actor: ctx.user.email,
        action: "CREATE",
        entityType: "budget",
        entityId: saved.id,
        newValue: saved,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      }),
    ]);

    return apiSuccess({ budget: { ...saved, limit: saved.limitMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const url = new URL(req.url);
    const id = Number(url.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return apiError(400, "INVALID_ID", "Budget ID is required.");
    }
    const deleted = await deleteBudgetForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Budget not found.");
    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "DELETE",
      entityType: "budget",
      entityId: id,
      oldValue: deleted,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
