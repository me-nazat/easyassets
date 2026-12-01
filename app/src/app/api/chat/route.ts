import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createCoachStream, isAiAvailable } from "@/lib/ai";
import { handleRouteError } from "@/lib/api-errors";
import { buildFinancialContextSummary } from "@/lib/financialContext";
import { parseJsonBody } from "@/lib/validation";
import {
  insertChatMessageForUser,
  listChatMessagesForUser,
  unlockAchievementForUser,
} from "@/repositories/planning.repo";

const chatPostSchema = z.object({
  sessionId: z.string().trim().min(1).max(80).default("default"),
  message: z.string().trim().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, chatPostSchema);

    if (!isAiAvailable()) {
      return NextResponse.json(
        {
          ok: false,
          code: "AI_NOT_CONFIGURED",
          error: "AI Coach is not configured yet. Add a Gemini or OpenRouter key to enable responses.",
        },
        { status: 503 }
      );
    }

    const [history, contextSummary] = await Promise.all([
      listChatMessagesForUser(ctx.user.id, body.sessionId, 20),
      buildFinancialContextSummary(ctx.user.id, ctx.user.currency),
    ]);

    const promptHistory = [
      ...history
        .filter((m): m is typeof m & { role: "user" | "assistant" } => m.role !== "system")
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: body.message },
    ];

    const upstream = await createCoachStream(promptHistory, contextSummary);
    if (!upstream) {
      return NextResponse.json(
        {
          ok: false,
          code: "AI_UNREACHABLE",
          error: "Unable to reach the AI model right now. Please retry shortly.",
        },
        { status: 503 }
      );
    }

    await insertChatMessageForUser({
      userId: ctx.user.id,
      sessionId: body.sessionId,
      role: "user",
      content: body.message,
    });
    await unlockAchievementForUser(ctx.user.id, "ai_coach");

    const [clientBranch, dbBranch] = upstream.tee();

    void (async () => {
      try {
        const reader = dbBranch.getReader();
        const decoder = new TextDecoder();
        let full = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          full += decoder.decode(value, { stream: true });
        }
        if (full.trim()) {
          await insertChatMessageForUser({
            userId: ctx.user.id,
            sessionId: body.sessionId,
            role: "assistant",
            content: full.trim(),
          });
        }
      } catch {
        // Ignore background stream persistence failures
      }
    })();

    return new Response(clientBranch, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-EasyAssets-AI-Configured": "1",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
