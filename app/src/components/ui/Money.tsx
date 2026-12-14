"use client";

import { useOptionalAppCore } from "@/contexts/AppContext";
import {
  formatCurrencyParts,
  type FormatCurrencyOptions,
} from "@/lib/currency";
import { cn } from "@/lib/utils";

export interface MoneyProps {
  value: number;
  currency?: string;
  options?: FormatCurrencyOptions;
  compact?: boolean;
  showSign?: boolean;
  decimals?: number;
  numerals?: "latin" | "bengali";
  maskPrivacy?: boolean;
  symbolClassName?: string;
  digitsClassName?: string;
  className?: string;
}

/**
 * Renders any monetary figure with optical symbol control:
 * `৳` and Indic currency glyphs render in `--font-bengali` with baseline calibration
 * while digits align cleanly with tabular lining figures.
 */
export function Money({
  value,
  currency,
  options,
  compact,
  showSign,
  decimals,
  numerals,
  maskPrivacy = false,
  symbolClassName,
  digitsClassName,
  className,
}: MoneyProps) {
  const app = useOptionalAppCore();
  const resolvedCode = currency ?? app?.currency ?? "BDT";
  const resolvedNumerals = numerals ?? options?.numerals;
  const parts = formatCurrencyParts(value, resolvedCode, {
    compact: compact ?? options?.compact,
    showSign: showSign ?? options?.showSign,
    decimals: decimals ?? options?.decimals,
    numerals: resolvedNumerals,
  });

  const blurred = maskPrivacy && Boolean(app?.privacyMode);
  const isTaka = parts.symbol === "৳";

  return (
    <span
      data-currency={parts.code}
      lang={resolvedNumerals === "bengali" ? "bn" : undefined}
      className={cn(
        "ea-numeric inline-flex items-baseline whitespace-nowrap tabular-nums",
        maskPrivacy && "transition-[filter,opacity] duration-[var(--duration-hover)]",
        blurred && "blur-[7px] select-none opacity-80",
        className
      )}
    >
      {parts.sign ? <span aria-hidden="true">{parts.sign}</span> : null}
      <span
        data-currency-symbol={parts.code}
        className={cn(
          "ea-currency-symbol",
          isTaka && "ea-taka-glyph",
          symbolClassName
        )}
      >
        {parts.symbol}
      </span>
      <span className={cn("ea-numeric tabular-nums", digitsClassName)}>{parts.digits}</span>
    </span>
  );
}
