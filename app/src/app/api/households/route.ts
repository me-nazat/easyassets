import crypto from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createHouseholdExpenseForUser,
  createHouseholdForUser,
  joinHouseholdByCode,
  listHouseholdExpensesForUser,
  listHouseholdsForUser,
} from "@/repositories/collaboration.repo";

const hhPostSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), name: z.string().trim().min(2).max(80) }),
  z.object({ action: z.literal("join"), inviteCode: z.string().trim().min(4).max(32) }),
  z.object({
    action: z.literal("add_expense"),
    householdId: z.number().int().positive(),
    description: z.string().trim().min(1).max(200),
    amount: z.number().positive(),
    currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
    category: z.string().trim().min(1).max(60).default("Household"),
  }),
]);

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const [households, expenses] = await Promise.all([
      listHouseholdsForUser(ctx.user.id),
      listHouseholdExpensesForUser(ctx.user.id),
    ]);
    return apiSuccess({
      households,
      expenses: expenses.map((e) => ({ ...e, amount: e.amountMinor / 100 })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, hhPostSchema);

    if (body.action === "create") {
      const code = crypto.randomBytes(4).toString("hex").toUpperCase();
      const created = await createHouseholdForUser({
        userId: ctx.user.id,
        name: body.name,
        inviteCode: code,
      });
      return apiSuccess({ household: created }, 201);
    }

    if (body.action === "join") {
      const joined = await joinHouseholdByCode(ctx.user.id, body.inviteCode);
      if (!joined) return apiError(404, "INVITE_NOT_FOUND", "Household invite code not found.");
      return apiSuccess({ household: joined });
    }

    const expense = await createHouseholdExpenseForUser({
      householdId: body.householdId,
      userId: ctx.user.id,
      description: body.description,
      amountMinor: toMinorUnits(body.amount),
      currency: body.currency,
      category: body.category,
    });
    if (!expense) {
      return apiError(404, "NOT_FOUND", "Household not found.");
    }
    return apiSuccess({ expense }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
