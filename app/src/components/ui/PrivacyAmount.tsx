"use client";

import { useApp } from "@/contexts/AppContext";
import { formatCurrency, type FormatCurrencyOptions } from "@/lib/currency";
import { cn } from "@/lib/utils";

interface PrivacyAmountProps {
  amount: number;
  currency?: string;
  options?: FormatCurrencyOptions;
  className?: string;
}

export function PrivacyAmount({
  amount,
  currency,
  options,
  className,
}: PrivacyAmountProps) {
  const { privacyMode, currency: baseCurrency } = useApp();
  const formatted = formatCurrency(amount, currency ?? baseCurrency, options);

  return (
    <span
      className={cn(
        "tabular-nums transition-[filter,opacity] duration-150",
        privacyMode ? "blur-[7px] select-none opacity-80" : "",
        className
      )}
    >
      {formatted}
    </span>
  );
}
