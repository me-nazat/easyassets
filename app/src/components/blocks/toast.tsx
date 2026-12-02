"use client";

import { useState } from "react";
import { CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon } from "@heroicons/react/24/outline";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

export type ToastTone = "success" | "info" | "warning";

export interface ToastBlockProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  tone?: ToastTone;
  showInlineCard?: boolean;
  className?: string;
}

const TONE_RING: Record<ToastTone, string> = {
  success: "border-accent-emerald/35 text-[var(--ea-emerald-text)]",
  info: "border-primary/35 text-[var(--ea-primary-text)]",
  warning: "border-accent-amber/35 text-[var(--ea-amber-text)]",
};

export function ToastBlock({
  title = en.blocks.toastTitle,
  description = "Updated BDT cashflow summary across bKash Wallet and City Bank.",
  buttonLabel = en.blocks.toastButton,
  tone = "success",
  showInlineCard = true,
  className,
}: ToastBlockProps) {
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);

  const triggerToast = () => {
    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setLastTriggered(timestamp);
    if (tone === "success") {
      toast.success(title, { description });
    } else if (tone === "warning") {
      toast.warning(title, { description });
    } else {
      toast.info(title, { description });
    }
  };

  const Icon =
    tone === "success"
      ? CheckCircleIcon
      : tone === "warning"
        ? ExclamationTriangleIcon
        : InformationCircleIcon;

  return (
    <div className={cn("space-y-3", className)}>
      {showInlineCard ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] p-3.5 shadow-[var(--shadow-soft)]"
        >
          <span className={cn("mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border", TONE_RING[tone])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-semibold text-[var(--ea-ink)]">{title}</p>
            <p className="text-xs text-[var(--ea-ink-muted)]">{description}</p>
            {lastTriggered ? (
              <p className="text-[length:var(--text-caption)] text-[var(--ea-emerald-text)]">
                Dispatched at {lastTriggered}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      <Button type="button" variant="secondary" size="sm" onClick={triggerToast}>
        {buttonLabel}
      </Button>
    </div>
  );
}
