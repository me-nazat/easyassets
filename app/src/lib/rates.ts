import { FALLBACK_USD_RATES } from "@/lib/currency";

interface RateCache {
  rates: Record<string, number>;
  updatedAt: number;
  source: "live" | "fallback";
}

let cachedRates: RateCache | null = null;
const ONE_HOUR_MS = 60 * 60 * 1000;

export async function getUsdExchangeRates(): Promise<RateCache> {
  const now = Date.now();
  if (cachedRates && now - cachedRates.updatedAt < ONE_HOUR_MS) {
    return cachedRates;
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = (await res.json()) as { rates?: Record<string, number> };
      if (json.rates && typeof json.rates.BDT === "number") {
        cachedRates = {
          rates: { ...FALLBACK_USD_RATES, ...json.rates },
          updatedAt: now,
          source: "live",
        };
        return cachedRates;
      }
    }
  } catch {
    // Fallback below
  }

  cachedRates = {
    rates: FALLBACK_USD_RATES,
    updatedAt: now,
    source: "fallback",
  };
  return cachedRates;
}
