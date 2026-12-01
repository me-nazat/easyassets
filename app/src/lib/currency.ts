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
  numerals?: "latin" | "bengali";
}

export interface CurrencyParts {
  symbol: string;
  digits: string;
  sign: string;
  code: string;
  full: string;
}

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

export function toBengaliDigits(value: string): string {
  return value.replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

const COMPACT_NF_CACHE = new Map<string, Intl.NumberFormat>();
const STANDARD_NF_CACHE = new Map<string, Intl.NumberFormat>();

function getCachedCompactFormatter(locale: string): Intl.NumberFormat {
  let nf = COMPACT_NF_CACHE.get(locale);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    });
    COMPACT_NF_CACHE.set(locale, nf);
  }
  return nf;
}

function getCachedStandardFormatter(
  locale: string,
  minFractionDigits: number,
  maxFractionDigits: number
): Intl.NumberFormat {
  const key = `${locale}|${minFractionDigits}|${maxFractionDigits}`;
  let nf = STANDARD_NF_CACHE.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, {
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    });
    STANDARD_NF_CACHE.set(key, nf);
  }
  return nf;
}

/**
 * Separates currency sign, glyph symbol, and tabular numerals so UI components
 * (`<Money>`) can render U+09F3 (৳) in Noto Sans Bengali at optical baseline parity
 * while keeping numeric formatting single-sourced across the product.
 */
export function formatCurrencyParts(
  amount: number,
  currencyCode: string = "BDT",
  options: FormatCurrencyOptions = {}
): CurrencyParts {
  const code = currencyCode.toUpperCase();
  const meta = isSupportedCurrency(code) ? CURRENCY_CATALOG[code] : undefined;
  const symbol = meta?.symbol ?? code;
  const symbolPadding = meta ? "" : " ";
  const decimals = options.decimals ?? meta?.decimals ?? 2;
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "-" : options.showSign && safe > 0 ? "+" : "";
  const locale = meta?.locale ?? "en-US";
  const minFractionDigits = Number.isInteger(abs) && decimals > 0 ? 0 : decimals;

  const rawDigits =
    options.compact && abs >= 1000
      ? getCachedCompactFormatter(locale).format(abs)
      : getCachedStandardFormatter(locale, minFractionDigits, decimals).format(abs);

  const digits = options.numerals === "bengali" ? toBengaliDigits(rawDigits) : rawDigits;
  return {
    sign,
    symbol,
    digits,
    code,
    full: `${sign}${symbol}${symbolPadding}${digits}`,
  };
}

/**
 * Shared EasyAssets currency formatter. Always pairs with `tabular-nums` in UI.
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = "BDT",
  options: FormatCurrencyOptions = {}
): string {
  return formatCurrencyParts(amount, currencyCode, options).full;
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
