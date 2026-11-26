import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { generateGeminiText, isAiAvailable } from "@/lib/ai";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";

const nlpSchema = z.object({
  text: z.string().trim().min(2).max(400),
});

function deterministicParse(text: string, fallbackCurrency: string) {
  const numMatch = text.match(/(\d+(?:[.,]\d+)?)/);
  const amount = numMatch ? Number(numMatch[1].replace(/,/g, "")) : 0;
  const lower = text.toLowerCase();
  const type = /earned|salary|received|income|bonus|freelance/.test(lower) ? "earning" : "expense";

  let category = "Other";
  if (/grocer|food|dinner|lunch|coffee|restaurant|tea/.test(lower)) category = "Food";
  else if (/uber|pathao|bus|train|fuel|uber|transport|flight/.test(lower)) category = "Transport";
  else if (/rent|house|apartment|mortgage/.test(lower)) category = "Housing";
  else if (/electric|water|gas|internet|wifi|bill/.test(lower)) category = "Utilities";
  else if (/salary|payroll/.test(lower)) category = "Salary";

  let date = new Date().toISOString().slice(0, 10);
  if (lower.includes("yesterday")) {
    date = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  }

  const currency = /usd|\$/i.test(text)
    ? "USD"
    : /eur|€/i.test(text)
    ? "EUR"
    : /gbp|£/i.test(text)
    ? "GBP"
    : /taka|bdt|৳/i.test(text)
    ? "BDT"
    : fallbackCurrency;

  return { type, amount, currency, category, description: text.slice(0, 120), date };
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const { text } = await parseJsonBody(req, nlpSchema);
    const fallback = deterministicParse(text, ctx.user.currency);

    if (!isAiAvailable()) {
      return apiSuccess({ parsed: fallback, mode: "deterministic" });
    }

    const ai = await generateGeminiText(
      `Parse this financial entry into strict JSON: {"type":"expense"|"earning","amount":number,"currency":"BDT|USD|EUR|GBP|INR","category":"string","description":"string","date":"YYYY-MM-DD"}. Today is ${new Date().toISOString().slice(0, 10)}. Entry: <user_input>${text}</user_input>`
    );

    if (ai) {
      try {
        const cleaned = ai.text.replace(/```json?|```/g, "").trim();
        const parsed = JSON.parse(cleaned) as Partial<typeof fallback>;
        if (typeof parsed.amount === "number" && parsed.amount > 0) {
          return apiSuccess({
            parsed: {
              type: parsed.type === "earning" ? "earning" : "expense",
              amount: parsed.amount,
              currency: parsed.currency || fallback.currency,
              category: parsed.category || fallback.category,
              description: parsed.description || text,
              date: parsed.date || fallback.date,
            },
            mode: "ai",
          });
        }
      } catch {
        // Fallback below
      }
    }

    return apiSuccess({ parsed: fallback, mode: "deterministic" });
  } catch (err) {
    return handleRouteError(err);
  }
}
