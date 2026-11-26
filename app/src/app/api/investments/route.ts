import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createInvestmentForUser,
  deleteInvestmentForUser,
  listInvestmentsForUser,
} from "@/repositories/planning.repo";

const holdingSchema = z.object({
  assetType: z.enum(["stock", "etf", "crypto", "bond", "mutual_fund", "other"]),
  ticker: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(100),
  quantity: z.number().positive(),
  avgCost: z.number().min(0),
  currentPrice: z.number().min(0).optional(),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  notes: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listInvestmentsForUser(ctx.user.id);
    return apiSuccess({
      holdings: rows.map((h) => ({
        ...h,
        quantity: h.quantityMilli / 1000,
        avgCost: h.avgCostMinor / 100,
        currentPrice: h.currentPriceMinor / 100,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, holdingSchema);
    const created = await createInvestmentForUser({
      userId: ctx.user.id,
      assetType: body.assetType,
      ticker: body.ticker.toUpperCase(),
      name: body.name,
      quantityMilli: Math.round(body.quantity * 1000),
      avgCostMinor: toMinorUnits(body.avgCost),
      currentPriceMinor: toMinorUnits(body.currentPrice ?? body.avgCost),
      currency: body.currency,
      notes: body.notes,
    });
    return apiSuccess({ holding: created }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return apiError(400, "INVALID_ID", "Invalid ID.");
    const deleted = await deleteInvestmentForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Holding not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
