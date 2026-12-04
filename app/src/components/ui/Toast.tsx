"use client";

import { Toaster, toast as sonnerToast } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-[var(--ea-radius-md)] !border !border-[var(--ea-border)] !bg-[var(--ea-surface-3)] !text-[var(--ea-ink)] !shadow-[var(--ea-elev-4)]",
          title: "!font-medium !text-[var(--ea-ink)]",
          description: "!text-[var(--ea-ink-muted)]",
          actionButton:
            "!rounded-[var(--radius-control)] !bg-[image:var(--ea-cta-bg)] !text-[var(--ea-cta-ink)] !border !border-[var(--ea-cta-border)] !font-semibold !shadow-[var(--ea-cta-shadow)] hover:!brightness-105 focus-visible:!outline-2 focus-visible:!outline-[var(--ea-focus-ring)] active:!scale-95",
          cancelButton:
            "!rounded-[var(--radius-control)] !border !border-[var(--ea-border)] !bg-[var(--ea-surface-2)] !text-[var(--ea-ink-secondary)] hover:!bg-[var(--ea-surface-hover)] focus-visible:!outline-2 focus-visible:!outline-[var(--ea-gold)] active:!scale-95",
          closeButton:
            "!border !border-[var(--ea-border)] !bg-[var(--ea-surface-2)] !text-[var(--ea-ink-muted)] hover:!text-[var(--ea-ink)] hover:!border-[var(--ea-gold-border)] focus-visible:!outline-2 focus-visible:!outline-[var(--ea-gold)] active:!scale-95",
        },
      }}
    />
  );
}

export const toast = sonnerToast;
