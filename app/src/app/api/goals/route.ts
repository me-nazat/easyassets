import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  createGoalForUser,
  deleteGoalForUser,
  listGoalsForUser,
  unlockAchievementForUser,
  updateGoalForUser,
} from "@/repositories/planning.repo";

const goalCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  targetAmount: z.number().positive().max(9_999_999_999),
  savedAmount: z.number().min(0).max(9_999_999_999).default(0),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  deadline: z.string().nullable().optional(),
});

const goalPatchSchema = z.object({
  id: z.number().int().positive(),
  addAmount: z.number().min(-9_999_999).max(9_999_999).optional(),
  savedAmount: z.number().min(0).max(9_999_999_999).optional(),
  name: z.string().trim().min(1).max(100).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listGoalsForUser(ctx.user.id);
    return apiSuccess({
      goals: rows.map((g) => ({
        ...g,
        targetAmount: g.targetMinor / 100,
        savedAmount: g.savedMinor / 100,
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
    const body = await parseJsonBody(req, goalCreateSchema);

    const created = await createGoalForUser({
      userId: ctx.user.id,
      name: body.name,
      targetMinor: toMinorUnits(body.targetAmount),
      savedMinor: toMinorUnits(body.savedAmount),
      currency: body.currency,
      deadline: body.deadline ?? null,
    });

    await Promise.all([
      unlockAchievementForUser(ctx.user.id, "first_goal"),
      insertAuditLog({
        userId: ctx.user.id,
        actor: ctx.user.email,
        action: "CREATE",
        entityType: "goal",
        entityId: created.id,
        newValue: created,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      }),
    ]);

    return apiSuccess(
      {
        goal: {
          ...created,
          targetAmount: created.targetMinor / 100,
          savedAmount: created.savedMinor / 100,
        },
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, goalPatchSchema);
    const all = await listGoalsForUser(ctx.user.id);
    const target = all.find((g) => g.id === body.id);
    if (!target) return apiError(404, "NOT_FOUND", "Goal not found.");

    const nextSavedMinor =
      body.savedAmount !== undefined
        ? toMinorUnits(body.savedAmount)
        : body.addAmount !== undefined
        ? Math.max(0, target.savedMinor + toMinorUnits(body.addAmount))
        : target.savedMinor;

    const updated = await updateGoalForUser(body.id, ctx.user.id, {
      savedMinor: nextSavedMinor,
      ...(body.name !== undefined ? { name: body.name } : {}),
    });

    if (updated && updated.savedMinor >= updated.targetMinor) {
      await unlockAchievementForUser(ctx.user.id, "goal_funded");
    }

    return apiSuccess({
      goal: updated
        ? {
            ...updated,
            targetAmount: updated.targetMinor / 100,
            savedAmount: updated.savedMinor / 100,
          }
        : null,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return apiError(400, "INVALID_ID", "Invalid goal ID.");
    }
    const deleted = await deleteGoalForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Goal not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
