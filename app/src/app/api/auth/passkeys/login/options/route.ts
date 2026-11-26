import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { parseJsonBody } from "@/lib/validation";
import { startPasskeyAuthentication } from "@/services/auth.service";

const loginOptionsSchema = z.object({
  email: z.string().trim().email().optional(),
});

export async function POST(req: NextRequest) {
  const meta = extractRequestMeta(req);
  const rl = await checkSlidingRateLimit(`auth:pk_opts:${meta.ipAddress}`, 12, 60 * 1000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many passkey requests.");
  }

  try {
    const body = await parseJsonBody(req, loginOptionsSchema);
    const origin = req.headers.get("origin") || undefined;
    const options = await startPasskeyAuthentication(body.email, origin);
    return apiSuccess(options);
  } catch (err) {
    return handleRouteError(err);
  }
}
