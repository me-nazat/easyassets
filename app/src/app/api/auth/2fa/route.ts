import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { parseJsonBody } from "@/lib/validation";
import {
  beginTwoFactorSetup,
  disableTwoFactor,
  enableTwoFactor,
} from "@/services/auth.service";

const twoFaSchema = z.object({
  action: z.enum(["setup", "enable", "disable"]),
  code: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    return apiSuccess({ enabled: ctx.user.totpEnabled === 1 });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:2fa:${meta.ipAddress}`, 10, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many 2FA attempts.");
  }

  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, twoFaSchema);

    if (body.action === "setup") {
      const setup = await beginTwoFactorSetup(ctx.user);
      return apiSuccess(setup);
    }

    if (body.action === "enable") {
      if (!body.code) {
        return apiError(400, "TOTP_REQUIRED", "Enter the 6-digit code from your authenticator app.");
      }
      const result = await enableTwoFactor(ctx.user, body.code, meta.ipAddress, meta.userAgent);
      return apiSuccess(result);
    }

    const user = await disableTwoFactor(ctx.user, body.code, meta.ipAddress, meta.userAgent);
    return apiSuccess({ user });
  } catch (err) {
    return handleRouteError(err);
  }
}
