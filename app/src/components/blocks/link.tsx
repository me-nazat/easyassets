import Link from "next/link";
import { ArrowRightIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

export interface LinkBlockProps {
  label?: string;
  href?: string;
  description?: string;
  variant?: "inline" | "pill" | "card";
  external?: boolean;
  className?: string;
}

export function LinkBlock({
  label = en.blocks.linkLabel,
  href = "/transactions",
  description,
  variant = "pill",
  external = false,
  className,
}: LinkBlockProps) {
  const Icon = external ? ArrowTopRightOnSquareIcon : ArrowRightIcon;

  const baseClass =
    variant === "card"
      ? "group flex items-center justify-between gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-4 py-3 text-sm font-medium text-[var(--ea-ink)] transition-colors hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface-hover)]"
      : variant === "pill"
        ? "group inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-ink)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-primary-text)]"
        : "group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ea-primary-text)] underline-offset-4 hover:underline";

  const content = (
    <>
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {variant === "card" && description ? (
          <span className="mt-0.5 block text-xs font-normal text-[var(--ea-ink-muted)]">
            {description}
          </span>
        ) : null}
      </span>
      <Icon
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-[var(--ea-ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ea-primary-text)]"
      />
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("ea-focus-outline", baseClass, className)}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={cn("ea-focus-outline", baseClass, className)}>
      {content}
    </Link>
  );
}
