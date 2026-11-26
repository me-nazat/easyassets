import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createBillSplitForUser,
  deleteBillSplitForUser,
  listBillSplitsForUser,
  settleBillSplitForUser,
} from "@/repositories/collaboration.repo";

const splitCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  total: z.number().positive(),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  splitMode: z.enum(["equal", "percentage", "exact"]).default("equal"),
  participants: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        shareAmount: z.number().min(0),
      })
    )
    .min(1)
    .max(10),
});

const splitPatchSchema = z.object({
  id: z.number().int().positive(),
  settled: z.boolean(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listBillSplitsForUser(ctx.user.id);
    return apiSuccess({
      splits: rows.map((r) => ({
        ...r,
        total: r.totalMinor / 100,
        participants: JSON.parse(r.participantsJson) as Array<{ name: string; shareAmount: number }>,
        settled: r.settled === 1,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, splitCreateSchema);
    const created = await createBillSplitForUser({
      userId: ctx.user.id,
      title: body.title,
      totalMinor: toMinorUnits(body.total),
      currency: body.currency,
      splitMode: body.splitMode,
      participantsJson: JSON.stringify(body.participants),
    });
    return apiSuccess({ split: { ...created, total: created.totalMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, splitPatchSchema);
    const updated = await settleBillSplitForUser(body.id, ctx.user.id, body.settled ? 1 : 0);
    if (!updated) return apiError(404, "NOT_FOUND", "Split not found.");
    return apiSuccess({ split: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return apiError(400, "INVALID_ID", "Invalid ID.");
    const deleted = await deleteBillSplitForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Split not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
