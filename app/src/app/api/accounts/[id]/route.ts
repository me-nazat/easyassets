import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  deleteAccountForUser,
  findAccountByIdForUser,
  updateAccountForUser,
} from "@/repositories/accounts.repo";
import { insertAuditLog } from "@/repositories/audit.repo";

const patchAccountSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  currentBalance: z.number().min(-999_999_999).max(999_999_999).optional(),
  colorTag: z.string().max(32).optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const { id } = await context.params;
    const accountId = Number(id);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      return apiError(400, "INVALID_ID", "Invalid account ID.");
    }
    const existing = await findAccountByIdForUser(accountId, ctx.user.id);
    if (!existing) return apiError(404, "NOT_FOUND", "Account not found.");

    const body = await parseJsonBody(req, patchAccountSchema);
    const updated = await updateAccountForUser(accountId, ctx.user.id, {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.currentBalance !== undefined
        ? { currentBalanceMinor: toMinorUnits(body.currentBalance) }
        : {}),
      ...(body.colorTag !== undefined ? { colorTag: body.colorTag } : {}),
      ...(body.isArchived !== undefined ? { isArchived: body.isArchived ? 1 : 0 } : {}),
    });

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "UPDATE",
      entityType: "account",
      entityId: accountId,
      oldValue: existing,
      newValue: updated,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return apiSuccess({ account: updated });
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
    const accountId = Number(id);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      return apiError(400, "INVALID_ID", "Invalid account ID.");
    }
    const deleted = await deleteAccountForUser(accountId, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Account not found.");

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "DELETE",
      entityType: "account",
      entityId: accountId,
      oldValue: deleted,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return apiSuccess({ deleted: true, id: accountId });
  } catch (err) {
    return handleRouteError(err);
  }
}
