import { type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  extractRequestMeta,
} from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { rotateRefreshSession } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:refresh:${meta.ipAddress}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Refresh rate limit exceeded.");
  }

  try {
    const rawRefresh = req.cookies.get(REFRESH_COOKIE)?.value;
    if (!rawRefresh) {
      return apiError(401, "NO_REFRESH_TOKEN", "Refresh token missing.");
    }

    const issued = await rotateRefreshSession(rawRefresh);
    const res = apiSuccess({ user: issued.user });
    res.cookies.set(ACCESS_COOKIE, issued.accessToken, cookieOptions(issued.accessMaxAge));
    res.cookies.set(REFRESH_COOKIE, issued.refreshToken, cookieOptions(issued.refreshMaxAge));
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
