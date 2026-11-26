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
            "!rounded-2xl !border !border-[var(--ea-border-strong)] !bg-[var(--ea-surface)] !text-[var(--ea-ink)] !shadow-lg",
          description: "!text-[var(--ea-ink-secondary)]",
        },
      }}
    />
  );
}

export const toast = sonnerToast;
