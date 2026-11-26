import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isAiAvailable } from "@/lib/ai";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import {
  clearChatMessagesForUser,
  listChatMessagesForUser,
} from "@/repositories/planning.repo";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const sessionId = new URL(req.url).searchParams.get("sessionId") || "default";
    const messages = await listChatMessagesForUser(ctx.user.id, sessionId, 50);
    return apiSuccess({ messages, aiConfigured: isAiAvailable() });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const sessionId = new URL(req.url).searchParams.get("sessionId") || undefined;
    await clearChatMessagesForUser(ctx.user.id, sessionId);
    return apiSuccess({ cleared: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
