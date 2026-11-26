import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { isAiAvailable, scanReceiptWithGemini } from "@/lib/ai";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";

const scanSchema = z.object({
  imageBase64: z.string().min(20),
  mimeType: z.string().default("image/jpeg"),
});

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);
    const body = await parseJsonBody(req, scanSchema);

    if (!isAiAvailable()) {
      return apiSuccess({
        configured: false,
        message: "AI not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to enable receipt scanning.",
      });
    }

    const result = await scanReceiptWithGemini(body.imageBase64, body.mimeType);
    if (!result) {
      return apiSuccess({
        configured: true,
        extracted: null,
        message: "Could not extract structured receipt totals from this image.",
      });
    }

    return apiSuccess({ configured: true, extracted: result });
  } catch (err) {
    return handleRouteError(err);
  }
}
