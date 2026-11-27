"use client";

import { type FormatCurrencyOptions } from "@/lib/currency";
import { Money } from "./Money";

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
  return (
    <Money
      value={amount}
      currency={currency}
      options={options}
      maskPrivacy
      className={className}
    />
  );
}
