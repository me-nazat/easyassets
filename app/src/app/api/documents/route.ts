import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { syncReceiptToDrive } from "@/lib/google-drive";
import { parseJsonBody } from "@/lib/validation";
import {
  createDocumentForUser,
  listDocumentsForUser,
} from "@/repositories/planning.repo";

const docCreateSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(1).max(80).default("application/pdf"),
  documentType: z.string().trim().max(40).default("receipt"),
  ocrText: z.string().max(10000).default(""),
  base64Content: z.string().optional(),
  linkedTransactionId: z.number().int().positive().nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const q = new URL(req.url).searchParams.get("q")?.trim().toLowerCase() || "";
    const docs = await listDocumentsForUser(ctx.user.id);
    const filtered = q
      ? docs.filter(
          (d) =>
            d.fileName.toLowerCase().includes(q) ||
            d.ocrText.toLowerCase().includes(q) ||
            d.documentType.toLowerCase().includes(q)
        )
      : docs;
    return apiSuccess({ documents: filtered });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, docCreateSchema);

    let driveFileId: string | null = null;
    if (body.base64Content) {
      const syncResult = await syncReceiptToDrive({
        username: ctx.user.name,
        sessionId: String(ctx.sessionId),
        fileName: body.fileName,
        mimeType: body.mimeType,
        contentBuffer: Buffer.from(body.base64Content, "base64"),
      });
      driveFileId = syncResult.fileId ?? null;
    }

    const created = await createDocumentForUser({
      userId: ctx.user.id,
      fileName: body.fileName,
      mimeType: body.mimeType,
      documentType: body.documentType,
      ocrText: body.ocrText,
      driveFileId,
      linkedTransactionId: body.linkedTransactionId ?? null,
    });

    return apiSuccess({ document: created }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
