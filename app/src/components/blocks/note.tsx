import Link from "next/link";
import type { ReactNode } from "react";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  LightBulbIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

export type NoteTone = "info" | "tip" | "warning" | "emerald" | "rose";

export interface NoteBlockProps {
  title?: string;
  body?: string;
  tone?: NoteTone;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
  children?: ReactNode;
}

const TONE_MAP: Record<NoteTone, { box: string; iconColor: string; Icon: typeof InformationCircleIcon }> = {
  info: {
    box: "border-primary/25 bg-primary/5",
    iconColor: "text-[var(--ea-primary-text)]",
    Icon: InformationCircleIcon,
  },
  tip: {
    box: "border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]",
    iconColor: "text-[var(--ea-ink)]",
    Icon: LightBulbIcon,
  },
  warning: {
    box: "border-accent-amber/35 bg-accent-amber/5",
    iconColor: "text-[var(--ea-amber-text)]",
    Icon: ExclamationTriangleIcon,
  },
  emerald: {
    box: "border-accent-emerald/30 bg-accent-emerald/5",
    iconColor: "text-[var(--ea-emerald-text)]",
    Icon: CheckCircleIcon,
  },
  rose: {
    box: "border-accent-rose/30 bg-accent-rose/5",
    iconColor: "text-[var(--ea-rose-text)]",
    Icon: ShieldExclamationIcon,
  },
};

export function NoteBlock({
  title = en.blocks.noteTitle,
  body = en.blocks.noteBody,
  tone = "warning",
  actionLabel,
  actionHref,
  className,
  children,
}: NoteBlockProps) {
  const { box, iconColor, Icon } = TONE_MAP[tone];

  return (
    <aside
      role="note"
      className={cn(
        "rounded-[var(--ea-radius-md)] border p-4 text-sm",
        box,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconColor)} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          {title ? <p className="font-semibold text-[var(--ea-ink)]">{title}</p> : null}
          {children ? (
            <div className="text-[var(--ea-ink-secondary)] leading-relaxed">{children}</div>
          ) : (
            <p className="text-xs sm:text-sm text-[var(--ea-ink-secondary)] leading-relaxed">{body}</p>
          )}
          {actionLabel && actionHref ? (
            <div className="pt-1">
              <Link
                href={actionHref}
                className="inline-flex items-center text-xs font-semibold text-[var(--ea-primary-text)] hover:underline"
              >
                {actionLabel} →
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
