import { type NextRequest } from "next/server";
import { z } from "zod";
import { generateGeminiText, isAiAvailable } from "@/lib/ai";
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

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  laptop: ["computer", "macbook", "notebook", "tech", "electronics", "apple", "dell", "lenovo"],
  phone: ["mobile", "iphone", "samsung", "telecom", "electronics"],
  medical: ["pharmacy", "hospital", "clinic", "health", "doctor", "medicine"],
  tax: ["certificate", "tin", "nbr", "irs", "w-2", "1099", "deduction", "filing"],
  travel: ["flight", "hotel", "ticket", "boarding", "airline", "visa", "tour"],
  grocery: ["food", "unimart", "shwapno", "supermarket", "restaurant"],
};

function scoreDocumentMatch(
  doc: { fileName: string; ocrText: string; documentType: string; createdAt: string },
  query: string
): { score: number; reason: string } {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  const hay = `${doc.fileName} ${doc.documentType} ${doc.ocrText}`.toLowerCase();
  let score = 0;
  const matched: string[] = [];

  for (const tok of tokens) {
    if (hay.includes(tok)) {
      score += 3;
      matched.push(tok);
      continue;
    }
    const synonyms = SEMANTIC_SYNONYMS[tok] ?? [];
    for (const syn of synonyms) {
      if (hay.includes(syn)) {
        score += 2;
        matched.push(`${tok}≈${syn}`);
        break;
      }
    }
  }

  if (query.toLowerCase().includes("last month")) {
    const now = new Date();
    const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const prevMk = `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, "0")}`;
    if (doc.createdAt.startsWith(prevMk) || doc.ocrText.includes(prevMk)) {
      score += 3;
      matched.push("last-month");
    }
  }

  return {
    score,
    reason: matched.length > 0 ? `Matched: ${matched.slice(0, 3).join(", ")}` : "",
  };
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const url = new URL(req.url);
    const rawQ = url.searchParams.get("q")?.trim() || "";
    const q = rawQ.toLowerCase();
    const aiMode = url.searchParams.get("mode") === "ai";
    const docs = await listDocumentsForUser(ctx.user.id);

    if (!q) {
      return apiSuccess({ documents: docs, aiSearchUsed: false });
    }

    if (aiMode && isAiAvailable() && docs.length > 0) {
      const compactDocs = docs.slice(0, 40).map((d) => ({
        id: d.id,
        fileName: d.fileName,
        type: d.documentType,
        createdAt: d.createdAt.slice(0, 10),
        excerpt: d.ocrText.slice(0, 220),
      }));
      const gem = await generateGeminiText(
        `Match relevant documents for the query: "${rawQ}".\nDocuments JSON:\n${JSON.stringify(compactDocs)}\nReturn strict JSON array of matching IDs in relevance order: {"ids":[1,2]}`,
        "You are EasyAssets Document Search ranker. Return valid JSON only."
      );
      if (gem?.text) {
        const jsonMatch = gem.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]) as { ids?: number[] };
            if (Array.isArray(parsed.ids) && parsed.ids.length > 0) {
              const idSet = new Set(parsed.ids);
              const ordered = parsed.ids
                .map((id) => docs.find((d) => d.id === id))
                .filter((d): d is NonNullable<typeof d> => Boolean(d));
              for (const d of docs) {
                if (!idSet.has(d.id) && scoreDocumentMatch(d, rawQ).score > 0) ordered.push(d);
              }
              return apiSuccess({ documents: ordered, aiSearchUsed: true });
            }
          } catch {
            // Fall through to deterministic semantic scorer
          }
        }
      }
    }

    if (aiMode) {
      const ranked = docs
        .map((d) => ({ doc: d, ...scoreDocumentMatch(d, rawQ) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((r) => ({ ...r.doc, matchReason: r.reason }));
      return apiSuccess({ documents: ranked, aiSearchUsed: true });
    }

    const filtered = docs.filter(
      (d) =>
        d.fileName.toLowerCase().includes(q) ||
        d.ocrText.toLowerCase().includes(q) ||
        d.documentType.toLowerCase().includes(q)
    );
    return apiSuccess({ documents: filtered, aiSearchUsed: false });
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
      const raw = body.base64Content.includes(",") ? body.base64Content.split(",")[1] : body.base64Content;
      const syncResult = await syncReceiptToDrive({
        username: ctx.user.name,
        sessionId: String(ctx.sessionId),
        fileName: body.fileName,
        mimeType: body.mimeType,
        contentBuffer: Buffer.from(raw, "base64"),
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
