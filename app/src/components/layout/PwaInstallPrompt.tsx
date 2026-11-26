"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/Icon";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-[var(--ea-radius-md)] border border-primary/25 bg-primary/10 px-4 py-2.5 text-xs">
      <div className="flex items-center gap-2.5">
        <MaterialIcon name="download" size={20} className="text-[var(--ea-primary-text)]" />
        <span className="text-[var(--ea-ink)]">
          Install <strong>EasyAssets</strong> on this device for faster launch &amp; offline access.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => void handleInstall()}>
          Install
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install prompt"
          className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
        >
          <MaterialIcon name="close" size={20} />
        </button>
      </div>
    </div>
  );
}
