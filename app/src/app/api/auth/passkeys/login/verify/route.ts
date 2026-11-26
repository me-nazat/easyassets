import { type NextRequest } from "next/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  extractRequestMeta,
} from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { parseJsonBody } from "@/lib/validation";
import { finishPasskeyAuthentication } from "@/services/auth.service";

const loginVerifySchema = z.object({
  challenge: z.string().min(10),
  response: z.record(z.string(), z.unknown()),
});

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:pk_verify:${meta.ipAddress}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many passkey attempts.");
  }

  try {
    const body = await parseJsonBody(req, loginVerifySchema);
    const origin = req.headers.get("origin") || undefined;

    const issued = await finishPasskeyAuthentication({
      challenge: body.challenge,
      response: body.response as unknown as AuthenticationResponseJSON,
      originHeader: origin,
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
