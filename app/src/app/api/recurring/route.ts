import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { convertCurrencyAmount, SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { addDaysIso, toIsoDate } from "@/lib/dateUtils";
import { getUsdExchangeRates } from "@/lib/rates";
import { parseJsonBody } from "@/lib/validation";
import {
  createRecurringForUser,
  deleteRecurringForUser,
  listRecurringForUser,
  updateRecurringForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";

const recurringCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  kind: z.enum(["recurring", "subscription"]).default("subscription"),
  type: z.enum(["expense", "earning"]).default("expense"),
  amount: z.number().positive(),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  category: z.string().trim().min(1).max(64).default("Utilities"),
  frequency: z.enum(["weekly", "monthly", "yearly"]).default("monthly"),
  nextDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const recurringPatchSchema = z.object({
  id: z.number().int().positive(),
  active: z.boolean().optional(),
  nextDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const sixtyDaysAgo = addDaysIso(toIsoDate(), -60);
    const [{ rates }, rows, recentTxs] = await Promise.all([
      getUsdExchangeRates(),
      listRecurringForUser(ctx.user.id),
      listTransactionsForUser(ctx.user.id, { startDate: sixtyDaysAgo, limit: 500 }),
    ]);

    const userCurrency = ctx.user.currency || "BDT";
    const toMonthlyBase = (amt: number, cur: string, freq: "weekly" | "monthly" | "yearly") => {
      const converted = convertCurrencyAmount(amt, cur, userCurrency, rates);
      const mult = freq === "weekly" ? 4.33 : freq === "yearly" ? 1 / 12 : 1;
      return converted * mult;
    };

    const unusedIds: number[] = [];
    const byCategoryActive = new Map<string, Array<{ id: number; name: string; monthly: number }>>();

    const enriched = rows.map((r) => {
      const amount = r.amountMinor / 100;
      const active = r.active === 1;
      const monthlyBase = toMonthlyBase(amount, r.currency, r.frequency);
      const tokens = r.name
        .toLowerCase()
        .split(/[\s&/+-]+/)
        .filter((w) => w.length >= 4);

      const hasMatchingTx = recentTxs.some((tx) => {
        const hay = `${tx.description} ${tx.category}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      });

      const potentiallyUnused =
        active && r.kind === "subscription" && r.type === "expense" && !hasMatchingTx;
      if (potentiallyUnused) unusedIds.push(r.id);

      if (active && r.type === "expense") {
        const arr = byCategoryActive.get(r.category) ?? [];
        arr.push({ id: r.id, name: r.name, monthly: monthlyBase });
        byCategoryActive.set(r.category, arr);
      }

      return {
        ...r,
        amount,
        active,
        monthlyEquivalent: Math.round(monthlyBase * 100) / 100,
        potentiallyUnused,
      };
    });

    const overlappingClusters: Array<{ category: string; names: string[]; savingsEstimate: number }> = [];
    for (const [cat, list] of byCategoryActive.entries()) {
      if (list.length >= 2) {
        const sorted = [...list].sort((a, b) => a.monthly - b.monthly);
        overlappingClusters.push({
          category: cat,
          names: list.map((x) => x.name),
          savingsEstimate: Math.round(sorted[0].monthly),
        });
      }
    }

    const unusedSavings = enriched
      .filter((i) => i.potentiallyUnused)
      .reduce((s, i) => s + i.monthlyEquivalent, 0);
    const overlapSavings = overlappingClusters.reduce((s, o) => s + o.savingsEstimate, 0);

    return apiSuccess({
      items: enriched,
      analysis: {
        unusedCount: unusedIds.length,
        unusedNames: enriched.filter((i) => i.potentiallyUnused).map((i) => i.name),
        overlappingClusters,
        estimatedMonthlySavings: Math.round(unusedSavings + overlapSavings),
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, recurringCreateSchema);
    const created = await createRecurringForUser({
      userId: ctx.user.id,
      name: body.name,
      kind: body.kind,
      type: body.type,
      amountMinor: toMinorUnits(body.amount),
      currency: body.currency,
      category: body.category,
      frequency: body.frequency,
      nextDate: body.nextDate,
    });
    return apiSuccess({ item: { ...created, amount: created.amountMinor / 100, active: true } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, recurringPatchSchema);
    const updated = await updateRecurringForUser(body.id, ctx.user.id, {
      ...(body.active !== undefined ? { active: body.active ? 1 : 0 } : {}),
      ...(body.nextDate !== undefined ? { nextDate: body.nextDate } : {}),
    });
    if (!updated) return apiError(404, "NOT_FOUND", "Item not found.");
    return apiSuccess({ item: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return apiError(400, "INVALID_ID", "Invalid ID.");
    const deleted = await deleteRecurringForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Item not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
