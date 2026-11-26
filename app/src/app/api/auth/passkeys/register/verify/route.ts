import { type NextRequest } from "next/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import { finishPasskeyRegistration } from "@/services/auth.service";

const registerVerifySchema = z.object({
  name: z.string().trim().min(1).max(80).default("Primary Passkey"),
  challenge: z.string().min(10),
  response: z.record(z.string(), z.unknown()),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, registerVerifySchema);
    const origin = req.headers.get("origin") || undefined;

    const passkey = await finishPasskeyRegistration({
      user: ctx.user,
      name: body.name,
      challenge: body.challenge,
      response: body.response as unknown as RegistrationResponseJSON,
      originHeader: origin,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return apiSuccess({
      passkey: {
        id: passkey.id,
        name: passkey.name,
        createdAt: passkey.createdAt,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
