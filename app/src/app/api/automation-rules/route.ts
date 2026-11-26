import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import {
  createAutomationRuleForUser,
  deleteAutomationRuleForUser,
  listAutomationRulesForUser,
  toggleAutomationRuleForUser,
} from "@/repositories/planning.repo";

const ruleCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  triggerType: z.enum(["description_contains", "amount_above"]).default("description_contains"),
  triggerValue: z.string().trim().min(1).max(120),
  actionType: z.enum(["set_category", "flag_tax"]).default("set_category"),
  actionValue: z.string().trim().min(1).max(64),
});

const rulePatchSchema = z.object({
  id: z.number().int().positive(),
  active: z.boolean(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rules = await listAutomationRulesForUser(ctx.user.id);
    return apiSuccess({ rules: rules.map((r) => ({ ...r, active: r.active === 1 })) });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, ruleCreateSchema);
    const created = await createAutomationRuleForUser({
      userId: ctx.user.id,
      ...body,
    });
    return apiSuccess({ rule: { ...created, active: true } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, rulePatchSchema);
    const updated = await toggleAutomationRuleForUser(body.id, ctx.user.id, body.active ? 1 : 0);
    if (!updated) return apiError(404, "NOT_FOUND", "Rule not found.");
    return apiSuccess({ rule: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return apiError(400, "INVALID_ID", "Invalid ID.");
    const deleted = await deleteAutomationRuleForUser(id, ctx.user.id);
    if (!deleted) return apiError(404, "NOT_FOUND", "Rule not found.");
    return apiSuccess({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
