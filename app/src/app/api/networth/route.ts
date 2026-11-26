import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { encryptField } from "@/lib/crypto";
import { parseJsonBody } from "@/lib/validation";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  createNetWorthItemForUser,
  deleteNetWorthItemForUser,
  listNetWorthForUser,
  updateNetWorthItemForUser,
} from "@/repositories/planning.repo";

const nwCreateSchema = z.object({
  label: z.string().trim().min(1).max(100),
  kind: z.enum(["asset", "liability", "snapshot"]).default("asset"),
  amount: z.number().min(0).max(9_999_999_999),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  note: z.string().trim().max(300).default(""),
  recordedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const nwPatchSchema = z.object({
  id: z.number().int().positive(),
  label: z.string().trim().min(1).max(100).optional(),
  kind: z.enum(["asset", "liability", "snapshot"]).optional(),
  amount: z.number().min(0).max(9_999_999_999).optional(),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  note: z.string().trim().max(300).optional(),
  recordedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listNetWorthForUser(ctx.user.id);
    return apiSuccess({
      items: rows.map((r) => ({
        ...r,
        amount: r.amountMinor / 100,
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
    const body = await parseJsonBody(req, nwCreateSchema);
    const amountMinor = toMinorUnits(body.amount);

    const created = await createNetWorthItemForUser({
      userId: ctx.user.id,
      label: body.label,
      kind: body.kind,
      amountMinor,
      currency: body.currency,
      encryptedAmount: encryptField(String(amountMinor)),
      note: body.note,
      recordedDate: body.recordedDate ?? new Date().toISOString().slice(0, 10),
    });

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "CREATE",
      entityType: "networth",
      entityId: created.id,
      newValue: created,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return apiSuccess({ item: { ...created, amount: created.amountMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, nwPatchSchema);

    const patch: Parameters<typeof updateNetWorthItemForUser>[2] = {
      ...(body.label !== undefined ? { label: body.label } : {}),
      ...(body.kind !== undefined ? { kind: body.kind } : {}),
      ...(body.currency !== undefined ? { currency: body.currency } : {}),
      ...(body.note !== undefined ? { note: body.note } : {}),
      ...(body.recordedDate !== undefined ? { recordedDate: body.recordedDate } : {}),
    };
    if (body.amount !== undefined) {
      const amountMinor = toMinorUnits(body.amount);
      patch.amountMinor = amountMinor;
      patch.encryptedAmount = encryptField(String(amountMinor));
    }

    const updated = await updateNetWorthItemForUser(body.id, ctx.user.id, patch);
    if (!updated) return apiError(404, "NOT_FOUND", "Entry not found.");

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "UPDATE",
      entityType: "networth",
      entityId: body.id,
      newValue: updated,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return apiSuccess({ item: { ...updated, amount: updated.amountMinor / 100 } });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return apiError(400, "INVALID_ID", "Invalid net worth entry ID.");
    }
    const deleted = await deleteNetWorthItemForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Entry not found.");
    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "DELETE",
      entityType: "networth",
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
