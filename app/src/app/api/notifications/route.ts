import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import {
  listNotificationsForUser,
  markAllNotificationsReadForUser,
  markNotificationReadForUser,
} from "@/repositories/planning.repo";

const patchNotifSchema = z.object({
  id: z.number().int().positive().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listNotificationsForUser(ctx.user.id);
    return apiSuccess({
      notifications: rows.map((n) => ({ ...n, read: n.read === 1 })),
      unreadCount: rows.filter((n) => n.read === 0).length,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, patchNotifSchema);
    if (body.markAll) {
      await markAllNotificationsReadForUser(ctx.user.id);
    } else if (body.id) {
      await markNotificationReadForUser(body.id, ctx.user.id);
    }
    return apiSuccess({ updated: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
