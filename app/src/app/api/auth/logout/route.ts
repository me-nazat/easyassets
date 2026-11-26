import { type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  authenticateRequest,
  cookieOptions,
  extractRequestMeta,
} from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { logoutSession } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const meta = extractRequestMeta(req);
    const ctx = await authenticateRequest(req);
    if (ctx) {
      await logoutSession(ctx.user.id, ctx.sessionId, ctx.user.email, meta.ipAddress, meta.userAgent);
    }

    const res = apiSuccess({ loggedOut: true });
    res.cookies.set(ACCESS_COOKIE, "", cookieOptions(0));
    res.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
