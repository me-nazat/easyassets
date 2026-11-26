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
            "!rounded-[var(--ea-radius-md)] !border !border-[var(--ea-border-strong)] !bg-[var(--ea-surface-2)] !text-[var(--ea-ink)] !shadow-[var(--ea-elev-3)]",
          description: "!text-[var(--ea-ink-muted)]",
        },
      }}
    />
  );
}

export const toast = sonnerToast;
