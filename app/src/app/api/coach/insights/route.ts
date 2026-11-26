import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { generateOpenRouterInsights, isAiAvailable } from "@/lib/ai";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { buildFinancialContextSummary } from "@/lib/financialContext";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    if (!isAiAvailable()) {
      return apiSuccess({
        configured: false,
        insights: [
          "AI insights are not configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY to unlock tailored analysis.",
        ],
      });
    }

    const context = await buildFinancialContextSummary(ctx.user.id, ctx.user.currency);
    const text = await generateOpenRouterInsights(
      `Provide 3 concise, high-impact personal finance observations (bullet list, max 1 sentence each) based on:\n${context}`
    );

    const lines = (text || "")
      .split("\n")
      .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 4);

    return apiSuccess({
      configured: true,
      insights: lines.length ? lines : ["Your ledger is synced and ready for forecasting."],
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
