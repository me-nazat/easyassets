import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { parseJsonBody } from "@/lib/validation";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  listGoalsForUser,
  unlockAchievementForUser,
  updateGoalForUser,
  upsertBudgetForUser,
} from "@/repositories/planning.repo";
import { createUserTransaction } from "@/services/transactions.service";

const confirmSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("log_transaction"),
    payload: z.object({
      type: z.enum(["expense", "earning", "transfer"]).default("expense"),
      amount: z.number().positive(),
      currency: z.enum(SUPPORTED_CURRENCIES).optional(),
      category: z.string().trim().min(1).max(60).default("Other"),
      description: z.string().trim().max(240).default("Confirmed via AI Coach"),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }),
  }),
  z.object({
    action: z.literal("set_budget"),
    payload: z.object({
      category: z.string().trim().min(1).max(60),
      limit: z.number().positive(),
      currency: z.enum(SUPPORTED_CURRENCIES).optional(),
      month: z.number().int().min(1).max(12).optional(),
      year: z.number().int().min(2000).max(2100).optional(),
    }),
  }),
  z.object({
    action: z.literal("contribute_goal"),
    payload: z.object({
      id: z.number().int().positive().optional(),
      name: z.string().trim().optional(),
      addAmount: z.number().positive(),
    }),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, confirmSchema);

    if (body.action === "log_transaction") {
      const created = await createUserTransaction({
        userId: ctx.user.id,
        actorEmail: ctx.user.email,
        type: body.payload.type,
        amount: body.payload.amount,
        currency: body.payload.currency ?? ctx.user.currency,
        category: body.payload.category,
        description: body.payload.description,
        date: body.payload.date ?? toIsoDate(),
        ...meta,
      });
      return apiSuccess({ confirmed: true, action: body.action, transaction: created }, 201);
    }

    if (body.action === "set_budget") {
      const [defYear, defMonth] = toMonthKey().split("-").map(Number);
      const saved = await upsertBudgetForUser({
        userId: ctx.user.id,
        category: body.payload.category,
        limitMinor: toMinorUnits(body.payload.limit),
        currency: body.payload.currency ?? ctx.user.currency,
        month: body.payload.month ?? defMonth,
        year: body.payload.year ?? defYear,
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
          ...meta,
        }),
      ]);
      return apiSuccess({ confirmed: true, action: body.action, budget: saved }, 201);
    }

    const goals = await listGoalsForUser(ctx.user.id);
    const target =
      (body.payload.id ? goals.find((g) => g.id === body.payload.id) : undefined) ??
      (body.payload.name
        ? goals.find((g) => g.name.toLowerCase().includes(body.payload.name!.toLowerCase()))
        : undefined) ??
      goals[0];

    if (!target) {
      return apiError(404, "GOAL_NOT_FOUND", "No savings goal matched to receive this contribution.");
    }

    const updated = await updateGoalForUser(target.id, ctx.user.id, {
      savedMinor: target.savedMinor + toMinorUnits(body.payload.addAmount),
    });
    if (updated && updated.savedMinor >= updated.targetMinor) {
      await unlockAchievementForUser(ctx.user.id, "goal_funded");
    }
    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "UPDATE",
      entityType: "goal",
      entityId: target.id,
      oldValue: target,
      newValue: updated,
      ...meta,
    });
    return apiSuccess({ confirmed: true, action: body.action, goal: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}
