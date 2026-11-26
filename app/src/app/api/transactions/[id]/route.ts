import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  deleteUserTransaction,
  updateUserTransaction,
} from "@/services/transactions.service";

const patchTxSchema = z.object({
  type: z.enum(["expense", "earning", "transfer"]).optional(),
  amount: z.number().positive().max(999_999_999).optional(),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  category: z.string().trim().min(1).max(64).optional(),
  description: z.string().trim().max(500).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  taxSuggested: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const { id } = await context.params;
    const txId = Number(id);
    if (!Number.isInteger(txId) || txId <= 0) {
      return apiError(400, "INVALID_ID", "Invalid transaction ID.");
    }
    const body = await parseJsonBody(req, patchTxSchema);
    const updated = await updateUserTransaction({
      txId,
      userId: ctx.user.id,
      actorEmail: ctx.user.email,
      patch: body,
      ...meta,
    });
    return apiSuccess({ transaction: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const { id } = await context.params;
    const txId = Number(id);
    if (!Number.isInteger(txId) || txId <= 0) {
      return apiError(400, "INVALID_ID", "Invalid transaction ID.");
    }
    const result = await deleteUserTransaction({
      txId,
      userId: ctx.user.id,
      actorEmail: ctx.user.email,
      ...meta,
    });
    return apiSuccess(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
