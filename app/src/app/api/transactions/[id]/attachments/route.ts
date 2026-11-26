import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import {
  generateFileToken,
  isAllowedAttachmentMime,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/transaction-attachments";
import { parseJsonBody } from "@/lib/validation";
import {
  createAttachmentForUser,
  findTransactionByIdForUser,
  listAttachmentsForTransaction,
} from "@/repositories/transactions.repo";

const attachSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(1).max(80),
  dataUrl: z.string().min(20),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const { id } = await context.params;
    const txId = Number(id);
    const items = await listAttachmentsForTransaction(txId, ctx.user.id);
    return apiSuccess({ attachments: items });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const { id } = await context.params;
    const txId = Number(id);
    const tx = await findTransactionByIdForUser(txId, ctx.user.id);
    if (!tx) return apiError(404, "NOT_FOUND", "Transaction not found.");

    const body = await parseJsonBody(req, attachSchema);
    if (!isAllowedAttachmentMime(body.mimeType)) {
      return apiError(400, "INVALID_MIME", "Unsupported attachment format.");
    }
    const approxBytes = Math.ceil((body.dataUrl.length * 3) / 4);
    if (approxBytes > MAX_ATTACHMENT_BYTES) {
      return apiError(413, "FILE_TOO_LARGE", "Attachment exceeds 4 MB limit.");
    }

    const created = await createAttachmentForUser({
      userId: ctx.user.id,
      transactionId: txId,
      fileToken: generateFileToken(),
      fileName: body.fileName,
      mimeType: body.mimeType,
      sizeBytes: approxBytes,
      dataUrl: body.dataUrl,
    });
    return apiSuccess({ attachment: created }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
