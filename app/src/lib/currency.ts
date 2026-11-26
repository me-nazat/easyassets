export const SUPPORTED_CURRENCIES = [
  "BDT",
  "USD",
  "EUR",
  "GBP",
  "INR",
  "CAD",
  "AUD",
  "SGD",
  "JPY",
  "AED",
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export interface CurrencyDescriptor {
  code: SupportedCurrency;
  symbol: string;
  label: string;
  locale: string;
  decimals: number;
}

export const CURRENCY_CATALOG: Record<SupportedCurrency, CurrencyDescriptor> = {
  BDT: { code: "BDT", symbol: "৳", label: "Bangladeshi Taka", locale: "en-BD", decimals: 2 },
  USD: { code: "USD", symbol: "$", label: "US Dollar", locale: "en-US", decimals: 2 },
  EUR: { code: "EUR", symbol: "€", label: "Euro", locale: "en-IE", decimals: 2 },
  GBP: { code: "GBP", symbol: "£", label: "British Pound", locale: "en-GB", decimals: 2 },
  INR: { code: "INR", symbol: "₹", label: "Indian Rupee", locale: "en-IN", decimals: 2 },
  CAD: { code: "CAD", symbol: "C$", label: "Canadian Dollar", locale: "en-CA", decimals: 2 },
  AUD: { code: "AUD", symbol: "A$", label: "Australian Dollar", locale: "en-AU", decimals: 2 },
  SGD: { code: "SGD", symbol: "S$", label: "Singapore Dollar", locale: "en-SG", decimals: 2 },
  JPY: { code: "JPY", symbol: "¥", label: "Japanese Yen", locale: "ja-JP", decimals: 0 },
  AED: { code: "AED", symbol: "د.إ", label: "UAE Dirham", locale: "en-AE", decimals: 2 },
};

/** Fallback conversion rates relative to 1 USD when live rate feed is offline. */
export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  BDT: 121.5,
  EUR: 0.92,
  GBP: 0.79,
  INR: 84.4,
  CAD: 1.39,
  AUD: 1.53,
  SGD: 1.34,
  JPY: 153.2,
  AED: 3.6725,
};

export function isSupportedCurrency(code: string): code is SupportedCurrency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(code.toUpperCase());
}

export function getCurrencySymbol(code: string): string {
  const upper = code.toUpperCase();
  if (isSupportedCurrency(upper)) {
    return CURRENCY_CATALOG[upper].symbol;
  }
  return upper;
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  ratesFromUsd: Record<string, number> = FALLBACK_USD_RATES
): number {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return amount;
  const fromRate = ratesFromUsd[from] ?? FALLBACK_USD_RATES[from] ?? 1;
  const toRate = ratesFromUsd[to] ?? FALLBACK_USD_RATES[to] ?? 1;
  if (!fromRate || !Number.isFinite(fromRate)) return amount;
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}

export interface FormatCurrencyOptions {
  compact?: boolean;
  showSign?: boolean;
  decimals?: number;
}

/**
 * Shared EasyAssets currency formatter. Always pairs with `tabular-nums` in UI.
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = "BDT",
  options: FormatCurrencyOptions = {}
): string {
  const code = currencyCode.toUpperCase();
  const meta = isSupportedCurrency(code) ? CURRENCY_CATALOG[code] : undefined;
  const symbol = meta?.symbol ?? `${code} `;
  const decimals = options.decimals ?? meta?.decimals ?? 2;
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "-" : options.showSign && safe > 0 ? "+" : "";

  if (options.compact && abs >= 1000) {
    const formatted = new Intl.NumberFormat(meta?.locale ?? "en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(abs);
    return `${sign}${symbol}${formatted}`;
  }

  const formattedNumber = new Intl.NumberFormat(meta?.locale ?? "en-US", {
    minimumFractionDigits: Number.isInteger(abs) && decimals > 0 ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(abs);

  return `${sign}${symbol}${formattedNumber}`;
}

/** Integer minor-unit helpers (1 BDT = 100 poisha, 1 USD = 100 cents). */
export function toMinorUnits(majorAmount: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(majorAmount * factor);
}

export function fromMinorUnits(minorUnits: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return minorUnits / factor;
}
