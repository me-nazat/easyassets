"use client";

import { useEffect } from "react";

/**
 * Standalone recovery document. It renders outside the root layout, so it owns
 * its palette instead of relying on app CSS being present.
 */
const PALETTE_CSS = `
:root {
  --ge-bg: #FBF8F1;
  --ge-surface: #FFFEFA;
  --ge-ink: #1C1A15;
  --ge-muted: #6B6457;
  --ge-border: rgba(120, 95, 40, 0.18);
  --ge-accent: #C29B4B;
  --ge-accent-ink: #1C1A15;
  --ge-negative: #8A4B2A;
  --ge-metal: linear-gradient(135deg, #F1DFAE, #D4AF61 45%, #B38A3A 70%, #E9CF8C);
}
@media (prefers-color-scheme: dark) {
  :root {
    --ge-bg: #0E0C09;
    --ge-surface: #16130E;
    --ge-ink: #F3EEE2;
    --ge-muted: #A39A88;
    --ge-border: rgba(232, 211, 160, 0.16);
    --ge-accent: #D9B56A;
    --ge-accent-ink: #14110C;
    --ge-negative: #E0A18C;
  }
}
`;

export default function RootGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[EasyAssets GlobalError]", error.message);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: PALETTE_CSS }} />
      </head>
      <body
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--ge-bg)",
          color: "var(--ge-ink)",
          padding: 24,
          fontFamily: "var(--font-geist), system-ui, sans-serif",
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main
          style={{
            maxWidth: 460,
            width: "100%",
            borderRadius: 20,
            border: "1px solid var(--ge-border)",
            background: "var(--ge-surface)",
            padding: 32,
            textAlign: "center",
            boxShadow:
              "0 22px 52px -18px rgba(90, 68, 30, 0.24), 0 6px 14px -4px rgba(120, 95, 40, 0.09), inset 0 1px 0 rgba(255,255,255,0.35)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--ge-negative)",
            }}
          >
            Session Protected · Recovery Mode
          </p>
          <h1
            style={{
              margin: "14px 0 0",
              fontSize: 24,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              fontFamily: "var(--font-playfair), Georgia, serif",
              fontWeight: 600,
            }}
          >
            EasyAssets encountered an unexpected error
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.6, color: "var(--ge-muted)" }}>
            Your encrypted ledger and account balances are safe. Reload the application to continue.
          </p>
          <div style={{ display: "flex", justifyContent: "center", paddingTop: 18 }}>
            <button
              type="button"
              onClick={reset}
              style={{
                display: "inline-flex",
                height: 42,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 12,
                border: "1px solid rgba(143, 107, 38, 0.5)",
                background: "var(--ge-metal)",
                color: "var(--ge-accent-ink)",
                padding: "0 22px",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.55), 0 8px 20px -8px rgba(143, 107, 38, 0.34)",
              }}
            >
              Reload Application
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
