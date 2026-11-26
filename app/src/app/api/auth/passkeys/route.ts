import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import { listPasskeysForUser } from "@/repositories/sessions.repo";
import { removeUserPasskey } from "@/services/auth.service";

const deletePasskeySchema = z.object({
  id: z.number().int().positive(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const items = await listPasskeysForUser(ctx.user.id);
    return apiSuccess({
      passkeys: items.map((p) => ({
        id: p.id,
        name: p.name,
        credentialId: p.credentialId,
        lastUsedAt: p.lastUsedAt,
        createdAt: p.createdAt,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, deletePasskeySchema);
    await removeUserPasskey(
      ctx.user.id,
      body.id,
      ctx.user.email,
      meta.ipAddress,
      meta.userAgent
    );
    return apiSuccess({ deleted: true, id: body.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
