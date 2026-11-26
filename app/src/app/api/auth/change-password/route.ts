import { type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  extractRequestMeta,
  requireAuth,
} from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { changePasswordSchema, parseJsonBody } from "@/lib/validation";
import { changeUserPassword } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:chpw:${meta.ipAddress}`, 5, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many password change attempts.");
  }

  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, changePasswordSchema);
    await changeUserPassword({
      user: ctx.user,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const res = apiSuccess({ passwordUpdated: true, sessionsRevoked: true });
    res.cookies.set(ACCESS_COOKIE, "", cookieOptions(0));
    res.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
