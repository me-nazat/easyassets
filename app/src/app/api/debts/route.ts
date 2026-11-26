import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createDebtForUser,
  deleteDebtForUser,
  listDebtsForUser,
  updateDebtForUser,
} from "@/repositories/planning.repo";

const debtCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  debtType: z.enum(["credit_card", "personal_loan", "student_loan", "bnpl", "mortgage", "other"]),
  balance: z.number().min(0).max(9_999_999_999),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  aprPct: z.number().min(0).max(200),
  minimumPayment: z.number().min(0).max(99_999_999),
  dueDayOfMonth: z.number().int().min(1).max(31).nullable().optional(),
});

const debtPatchSchema = z.object({
  id: z.number().int().positive(),
  paymentAmount: z.number().positive().optional(),
  balance: z.number().min(0).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listDebtsForUser(ctx.user.id);
    return apiSuccess({
      debts: rows.map((d) => ({
        ...d,
        balance: d.balanceMinor / 100,
        initialBalance: d.initialBalanceMinor / 100,
        aprPct: d.aprBps / 100,
        minimumPayment: d.minimumPaymentMinor / 100,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, debtCreateSchema);
    const created = await createDebtForUser({
      userId: ctx.user.id,
      name: body.name,
      debtType: body.debtType,
      balanceMinor: toMinorUnits(body.balance),
      currency: body.currency,
      aprBps: Math.round(body.aprPct * 100),
      minimumPaymentMinor: toMinorUnits(body.minimumPayment),
      dueDayOfMonth: body.dueDayOfMonth ?? null,
    });
    return apiSuccess({ debt: { ...created, balance: created.balanceMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, debtPatchSchema);
    const rows = await listDebtsForUser(ctx.user.id);
    const target = rows.find((d) => d.id === body.id);
    if (!target) return apiError(404, "NOT_FOUND", "Debt record not found.");

    const nextBalanceMinor =
      body.balance !== undefined
        ? toMinorUnits(body.balance)
        : body.paymentAmount !== undefined
        ? Math.max(0, target.balanceMinor - toMinorUnits(body.paymentAmount))
        : target.balanceMinor;

    const updated = await updateDebtForUser(body.id, ctx.user.id, {
      balanceMinor: nextBalanceMinor,
    });
    return apiSuccess({ debt: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return apiError(400, "INVALID_ID", "Invalid ID.");
    const deleted = await deleteDebtForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Debt record not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
