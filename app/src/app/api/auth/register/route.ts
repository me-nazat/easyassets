import { type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  extractRequestMeta,
} from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { parseJsonBody, registerSchema } from "@/lib/validation";
import { registerUserAccount } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:register:${meta.ipAddress}`, 8, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many registration attempts. Please wait a minute.", undefined, {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  try {
    const body = await parseJsonBody(req, registerSchema);
    const issued = await registerUserAccount({
      ...body,
      ...meta,
    });

    const res = apiSuccess({ user: issued.user }, 201);
    res.cookies.set(ACCESS_COOKIE, issued.accessToken, cookieOptions(issued.accessMaxAge));
    res.cookies.set(REFRESH_COOKIE, issued.refreshToken, cookieOptions(issued.refreshMaxAge));
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
