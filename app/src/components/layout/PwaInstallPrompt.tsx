"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/Icon";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PWA_DISMISS_STORAGE_KEY = "easyassets-pwa-dismissed-at";
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const ACTIVE_DELAY_MS = 30_000;

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [activeReady, setActiveReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PWA_DISMISS_STORAGE_KEY);
      if (raw) {
        const ts = Number(raw);
        if (Number.isFinite(ts) && Date.now() - ts < COOLDOWN_MS) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setDismissed(true);
          return;
        }
      }
    } catch {
      // Ignore storage access restrictions
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    let engaged = false;
    const markEngaged = () => {
      engaged = true;
    };
    window.addEventListener("pointerdown", markEngaged, { once: true, passive: true });
    window.addEventListener("keydown", markEngaged, { once: true, passive: true });

    const timer = window.setTimeout(() => {
      if (engaged || document.visibilityState === "visible") {
        setActiveReady(true);
      }
    }, ACTIVE_DELAY_MS);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("pointerdown", markEngaged);
      window.removeEventListener("keydown", markEngaged);
      window.clearTimeout(timer);
    };
  }, []);

  if (!deferredPrompt || dismissed || !activeReady) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "dismissed") {
      handleDismiss();
    } else {
      setDeferredPrompt(null);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(PWA_DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-40 flex items-center justify-between gap-2.5 rounded-[var(--radius-control)] border border-primary/30 bg-[var(--ea-topbar-bg)] backdrop-blur-xl px-3.5 py-2 text-xs shadow-[var(--ea-elev-4)]"
    >
      <div className="flex items-center gap-2 min-w-0">
        <MaterialIcon name="download" size={16} className="shrink-0 text-[var(--ea-primary-text)]" />
        <span className="truncate text-[var(--ea-ink)]">
          Install <strong>EasyAssets</strong> for offline launch
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="sm" className="!h-8 !px-3" onClick={() => void handleInstall()}>
          Install
        </Button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
        >
          <MaterialIcon name="close" size={16} />
        </button>
      </div>
    </aside>
  );
}
