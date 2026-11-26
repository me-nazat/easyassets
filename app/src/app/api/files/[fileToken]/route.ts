import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { findAttachmentByTokenForUser } from "@/repositories/transactions.repo";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileToken: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const { fileToken } = await context.params;
    const file = await findAttachmentByTokenForUser(fileToken, ctx.user.id);
    if (!file) return apiError(404, "NOT_FOUND", "Attachment not found.");
    return apiSuccess({ file });
  } catch (err) {
    return handleRouteError(err);
  }
}
