"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { ScrollRuntimeTelemetry } from "@/components/ui/SmoothScroll";

interface ScrollHudMetrics {
  fps: number;
  medianMs: number;
  p95Ms: number;
  deltas: number[];
  infiniteAnims: number;
  willChangeCount: number;
  overlappingBlurs: number;
  scrollPaddingTop: string;
  headerHeightVar: string;
  scrollState: ScrollRuntimeTelemetry;
}

/**
 * Scroll & Compositor Diagnostics HUD.
 * Rendered solely when `?scrollhud=1` is active in the URL so production
 * builds carry zero runtime cost under normal navigation.
 */
export function ScrollHUD() {
  const pathname = usePathname();
  const [metrics, setMetrics] = useState<ScrollHudMetrics>({
    fps: 60,
    medianMs: 16.7,
    p95Ms: 16.7,
    deltas: [],
    infiniteAnims: 0,
    willChangeCount: 0,
    overlappingBlurs: 0,
    scrollPaddingTop: "65px",
    headerHeightVar: "65px",
    scrollState: {
      strategy: "native",
      resolvedStrategy: "native",
      lenisActive: false,
      lerp: null,
      smoothWheel: false,
      wheelMultiplier: null,
      touchMultiplier: null,
      syncTouch: false,
      autoRaf: false,
      paused: false,
    },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    let prev = performance.now();
    const ring: number[] = [];

    const scanDomMetrics = () => {
      const rootComputed = window.getComputedStyle(document.documentElement);
      const scrollPaddingTop = rootComputed.scrollPaddingTop || "0px";
      const headerHeightVar = rootComputed.getPropertyValue("--app-header-h").trim() || "65px";

      const anims = typeof document.getAnimations === "function" ? document.getAnimations() : [];
      const infiniteAnims = anims.filter((a) => {
        if (a.playState !== "running") return false;
        const timing = a.effect?.getComputedTiming?.();
        return timing?.iterations === Infinity;
      }).length;

      let willChangeCount = 0;
      let overlappingBlurs = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nodes = document.body.querySelectorAll<HTMLElement>("*");
      const limit = Math.min(nodes.length, 600);
      for (let i = 0; i < limit; i += 1) {
        const el = nodes[i];
        if (!el || el.closest('[data-scroll-hud="true"]')) continue;
        const st = window.getComputedStyle(el);
        if (st.willChange && st.willChange !== "auto") willChangeCount += 1;
        const bf = st.backdropFilter || (st as unknown as { webkitBackdropFilter?: string }).webkitBackdropFilter;
        if (bf && bf !== "none") {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) {
            overlappingBlurs += 1;
          }
        }
      }

      return {
        infiniteAnims,
        willChangeCount,
        overlappingBlurs,
        scrollPaddingTop,
        headerHeightVar,
      };
    };

    let domSnapshot = scanDomMetrics();
    let frameIdx = 0;

    const tick = (now: number) => {
      const dt = Math.min(120, Math.max(0.5, now - prev));
      prev = now;
      ring.push(dt);
      if (ring.length > 120) ring.shift();
      frameIdx += 1;

      if (frameIdx % 12 === 0) {
        domSnapshot = scanDomMetrics();
        const sorted = [...ring].sort((a, b) => a - b);
        const mid = sorted[Math.floor(sorted.length / 2)] ?? 16.7;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 16.7;
        const scrollState = window.__EA_SCROLL_STATE__ ?? {
          strategy: "native" as const,
          resolvedStrategy: "native" as const,
          lenisActive: false,
          lerp: null,
          smoothWheel: false,
          wheelMultiplier: null,
          touchMultiplier: null,
          syncTouch: false,
          autoRaf: false,
          paused: false,
        };

        setMetrics({
          fps: Math.min(144, Math.round(1000 / Math.max(4, mid))),
          medianMs: Number(mid.toFixed(1)),
          p95Ms: Number(p95.toFixed(1)),
          deltas: [...ring],
          ...domSnapshot,
          scrollState,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  const points =
    metrics.deltas.length > 1
      ? metrics.deltas
          .map((d, idx) => {
            const x = ((idx / Math.max(1, metrics.deltas.length - 1)) * 180).toFixed(1);
            const y = (36 - Math.min(34, (d / 40) * 32)).toFixed(1);
            return `${x},${y}`;
          })
          .join(" ")
      : "0,22 180,22";

  return (
    <aside
      data-scroll-hud="true"
      aria-label="Scroll performance HUD"
      className="fixed bottom-4 right-4 z-[9998] w-72 rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] p-3 text-[11px] font-mono text-[var(--ea-ink)] shadow-[var(--ea-elev-4)]"
    >
      <div className="flex items-center justify-between border-b border-[var(--ea-divider)] pb-1.5 mb-2">
        <span className="font-bold text-[var(--ea-primary-text)]">SCROLL HUD · {pathname}</span>
        <span
          className={
            metrics.fps >= 55
              ? "font-bold text-[var(--ea-emerald-text)]"
              : "font-bold text-[var(--ea-rose-text)]"
          }
        >
          {metrics.fps} fps
        </span>
      </div>

      <svg viewBox="0 0 180 38" className="w-full h-9 mb-2 rounded bg-[var(--ea-surface-2)]">
        <line x1="0" y1="22" x2="180" y2="22" stroke="var(--ea-border-strong)" strokeDasharray="3 3" />
        <polyline
          fill="none"
          stroke={metrics.p95Ms <= 32 ? "var(--color-accent-emerald)" : "var(--color-accent-rose)"}
          strokeWidth="1.5"
          points={points}
        />
      </svg>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
        <span>Median / P95:</span>
        <span className="text-right tabular-nums">
          {metrics.medianMs} / {metrics.p95Ms} ms
        </span>
        <span>Lenis Active:</span>
        <span className="text-right">
          {metrics.scrollState.lenisActive
            ? `yes (lerp ${metrics.scrollState.lerp})`
            : `no (${metrics.scrollState.resolvedStrategy})`}
        </span>
        <span>smoothWheel / syncTouch:</span>
        <span className="text-right">
          {String(metrics.scrollState.smoothWheel)} / {String(metrics.scrollState.syncTouch)}
        </span>
        <span>Infinite anims:</span>
        <span className="text-right tabular-nums">{metrics.infiniteAnims}</span>
        <span>will-change / blurs:</span>
        <span className="text-right tabular-nums">
          {metrics.willChangeCount} / {metrics.overlappingBlurs}
        </span>
        <span>scroll-pad / hdr-h:</span>
        <span className="text-right tabular-nums">
          {metrics.scrollPaddingTop} / {metrics.headerHeightVar}
        </span>
      </div>
    </aside>
  );
}
