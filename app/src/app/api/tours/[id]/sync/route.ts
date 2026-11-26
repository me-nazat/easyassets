import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { subscribeTourEvents } from "@/lib/tour-sync";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await requireAuth(req);
  const { id } = await context.params;
  const tourId = Number(id);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "connected", tourId })}\n\n`));
      const unsubscribe = subscribeTourEvents(tourId, (payload) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      });
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(`: keepalive\n\n`));
      }, 20000);
      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Ignore closed stream
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
