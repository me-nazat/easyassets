import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

const CATEGORY_STYLES: Record<string, { icon: string; tone: string }> = {
  food: {
    icon: "restaurant",
    tone: "bg-accent-amber/10 text-[var(--ea-amber-text)] border-accent-amber/20",
  },
  groceries: {
    icon: "shopping_cart",
    tone: "bg-accent-amber/10 text-[var(--ea-amber-text)] border-accent-amber/20",
  },
  transport: {
    icon: "directions_car",
    tone: "bg-primary/10 text-[var(--ea-primary-text)] border-primary/20",
  },
  housing: {
    icon: "home",
    tone: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  },
  utilities: {
    icon: "bolt",
    tone: "bg-primary/10 text-[var(--ea-primary-text)] border-primary/20",
  },
  entertainment: {
    icon: "movie",
    tone: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  },
  shopping: {
    icon: "shopping_bag",
    tone: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  },
  health: {
    icon: "favorite",
    tone: "bg-accent-rose/10 text-[var(--ea-rose-text)] border-accent-rose/20",
  },
  education: {
    icon: "school",
    tone: "bg-primary/10 text-[var(--ea-primary-text)] border-primary/20",
  },
  business: {
    icon: "work",
    tone: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  },
  travel: {
    icon: "flight",
    tone: "bg-primary/10 text-[var(--ea-primary-text)] border-primary/20",
  },
  salary: {
    icon: "payments",
    tone: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  },
  freelance: {
    icon: "auto_awesome",
    tone: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  },
  dividends: {
    icon: "account_balance",
    tone: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  },
  investment: {
    icon: "trending_up",
    tone: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  },
  savings: {
    icon: "savings",
    tone: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  },
};

export function CategoryIcon({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const key = category.trim().toLowerCase();
  const entry = CATEGORY_STYLES[key] ?? {
    icon: "sell",
    tone: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  };

  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border",
        entry.tone,
        className
      )}
    >
      <MaterialIcon name={entry.icon} size={20} />
    </span>
  );
}
