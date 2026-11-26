import { type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  extractRequestMeta,
} from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { loginSchema, parseJsonBody } from "@/lib/validation";
import { loginUserAccount } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:login:${meta.ipAddress}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many sign-in attempts. Please wait a minute.", undefined, {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  try {
    const body = await parseJsonBody(req, loginSchema);
    const issued = await loginUserAccount({
      ...body,
      ...meta,
    });

    const res = apiSuccess({ user: issued.user });
    res.cookies.set(ACCESS_COOKIE, issued.accessToken, cookieOptions(issued.accessMaxAge));
    res.cookies.set(REFRESH_COOKIE, issued.refreshToken, cookieOptions(issued.refreshMaxAge));
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
