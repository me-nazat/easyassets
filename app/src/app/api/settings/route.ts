import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import { insertAuditLog } from "@/repositories/audit.repo";
import { updateUserById } from "@/repositories/users.repo";
import { toPublicUser } from "@/services/auth.service";

const settingsPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  locale: z.enum(["en", "bn"]).optional(),
  theme: z.enum(["dark", "light"]).optional(),
  privacyMode: z.boolean().optional(),
  notifyBudget: z.boolean().optional(),
  notifyOverspend: z.boolean().optional(),
  benchmarkOptIn: z.boolean().optional(),
  demographicAgeTier: z.string().max(24).nullable().optional(),
  demographicRegion: z.string().max(32).nullable().optional(),
  dashboardLayout: z.string().max(4000).nullable().optional(),
  motionPreference: z.enum(["full", "reduced", "off"]).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    return apiSuccess({ user: toPublicUser(ctx.user) });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, settingsPatchSchema);

    const updated = await updateUserById(ctx.user.id, {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.currency !== undefined ? { currency: body.currency } : {}),
      ...(body.locale !== undefined ? { locale: body.locale } : {}),
      ...(body.theme !== undefined ? { theme: body.theme } : {}),
      ...(body.privacyMode !== undefined ? { privacyMode: body.privacyMode ? 1 : 0 } : {}),
      ...(body.notifyBudget !== undefined ? { notifyBudget: body.notifyBudget ? 1 : 0 } : {}),
      ...(body.notifyOverspend !== undefined
        ? { notifyOverspend: body.notifyOverspend ? 1 : 0 }
        : {}),
      ...(body.benchmarkOptIn !== undefined ? { benchmarkOptIn: body.benchmarkOptIn ? 1 : 0 } : {}),
      ...(body.demographicAgeTier !== undefined
        ? { demographicAgeTier: body.demographicAgeTier }
        : {}),
      ...(body.demographicRegion !== undefined
        ? { demographicRegion: body.demographicRegion }
        : {}),
      ...(body.dashboardLayout !== undefined ? { dashboardLayout: body.dashboardLayout } : {}),
    });

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "UPDATE",
      entityType: "user",
      entityId: ctx.user.id,
      oldValue: toPublicUser(ctx.user),
      newValue: updated ? toPublicUser(updated) : null,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const res = apiSuccess({ user: toPublicUser(updated!) });
    if (body.motionPreference) {
      res.cookies.set("ea-motion", body.motionPreference, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
