"use client";

import { BudgetBulletBar } from "@/components/charts/diagrams/BudgetBulletBar";

export interface MeterBlockProps {
  category?: string;
  spent?: number;
  limit?: number;
  projected?: number;
  daysRemaining?: number;
  currency?: string;
  compact?: boolean;
  className?: string;
}

export function MeterBlock({
  category = "Groceries & Bazar",
  spent = 18400,
  limit = 24000,
  projected = 22100,
  daysRemaining = 7,
  currency = "BDT",
  compact = false,
  className,
}: MeterBlockProps) {
  return (
    <BudgetBulletBar
      category={category}
      spent={spent}
      limit={limit}
      projected={projected}
      daysRemaining={daysRemaining}
      currency={currency}
      compact={compact}
      className={className}
    />
  );
}
