"use client";

import { formatCurrencyParts } from "@/lib/currency";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

function OdometerDigitColumn({ digit, enabled }: { digit: number; enabled: boolean }) {
  return (
    <span
      data-odometer-digit={digit}
      aria-hidden="true"
      className="relative inline-block h-[1.2em] w-[0.62em] overflow-hidden align-bottom tabular-nums"
    >
      <span
        style={{ transform: `translate3d(0, ${-digit * 10}%, 0)` }}
        className={cn(
          "flex flex-col leading-[1.2em] will-change-transform",
          enabled && "transition-transform duration-[var(--duration-fx)] ease-[cubic-bezier(0.2,0,0,1)]"
        )}
      >
        {DIGITS.map((d) => (
          <span key={d} className="block h-[1.2em] text-center">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Terminal-grade vertical rolling odometer digits for live FX quotes and rapid tick readouts.
 * Preserves Noto Sans Bengali glyph framing for U+09F3 (`৳`) and falls back to static text under
 * reduced motion or `off` mode.
 */
export function OdometerNumber({
  value,
  currency = "BDT",
  decimals,
  className,
}: {
  value: number;
  currency?: string;
  decimals?: number;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const parts = formatCurrencyParts(value, currency, { decimals });
  const isTaka = parts.symbol === "৳";
  const formattedText = `${parts.sign ?? ""}${parts.symbol}${parts.digits}`;

  return (
    <span
      aria-label={formattedText}
      className={cn("inline-flex items-baseline whitespace-nowrap tabular-nums", className)}
    >
      <span className="sr-only">{formattedText}</span>
      {parts.sign ? <span aria-hidden="true">{parts.sign}</span> : null}
      <span
        data-currency-symbol={parts.code}
        aria-hidden="true"
        className={cn("ea-currency-symbol", isTaka && "ea-taka-glyph")}
      >
        {parts.symbol}
      </span>
      <span aria-hidden="true" className="inline-flex items-baseline leading-[1.2em]">
        {Array.from(parts.digits).map((ch, idx) => {
          const code = ch.charCodeAt(0) - 48;
          if (enabled && code >= 0 && code <= 9) {
            return <OdometerDigitColumn key={`d-${parts.digits.length - idx}`} digit={code} enabled={enabled} />;
          }
          return (
            <span key={`c-${parts.digits.length - idx}`} className="inline-block">
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
}
