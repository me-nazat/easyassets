import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createTaxDeductionForUser,
  listTaxDeductionsForUser,
  updateTaxDeductionStatusForUser,
} from "@/repositories/planning.repo";

const taxCreateSchema = z.object({
  taxYear: z.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  deductionCategory: z.string().trim().min(1).max(80),
  amount: z.number().positive(),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  transactionId: z.number().int().positive().nullable().optional(),
});

const taxPatchSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "verified", "dismissed"]),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const yearParam = new URL(req.url).searchParams.get("year");
    const year = yearParam ? Number(yearParam) : undefined;
    const rows = await listTaxDeductionsForUser(ctx.user.id, year);
    return apiSuccess({
      deductions: rows.map((r) => ({ ...r, amount: r.amountMinor / 100 })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, taxCreateSchema);
    const created = await createTaxDeductionForUser({
      userId: ctx.user.id,
      taxYear: body.taxYear,
      deductionCategory: body.deductionCategory,
      amountMinor: toMinorUnits(body.amount),
      currency: body.currency,
      transactionId: body.transactionId ?? null,
    });
    return apiSuccess({ deduction: { ...created, amount: created.amountMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, taxPatchSchema);
    const updated = await updateTaxDeductionStatusForUser(body.id, ctx.user.id, body.status);
    return apiSuccess({ deduction: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}
