"use client";

import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { SplitRevealHeading } from "./SplitRevealHeading";

interface TourScene {
  id: string;
  step: string;
  label: string;
  title: string;
  caption: string;
  accent: string;
  metrics: Array<{ label: string; value: string; tone?: "emerald" | "primary" | "rose" }>;
}

const TOUR_SCENES: TourScene[] = [
  {
    id: "dashboard",
    step: "01",
    label: "Dashboard",
    title: "Net Worth & Cash Pulse in one view",
    caption:
      "Start with your consolidated BDT balance sheet, period change, liquid cash, and category velocity before inspecting individual budgets.",
    accent: "clarity",
    metrics: [
      { label: "Net Worth", value: "৳ 19,20,000", tone: "primary" },
      { label: "Monthly Surplus", value: "+৳ 1,12,800", tone: "emerald" },
      { label: "Health Score", value: "88 / 100", tone: "emerald" },
    ],
  },
  {
    id: "mymonth",
    step: "02",
    label: "My Month",
    title: "Every day mapped on a cash-flow grid",
    caption:
      "Spot heavy spending weekends, check daily inflow-to-outflow ratio bars, and edit or duplicate any day's entries inside the shared drawer.",
    accent: "rhythm",
    metrics: [
      { label: "Active Days", value: "22 logged", tone: "primary" },
      { label: "Peak Outflow", value: "−৳ 32,000 (Rent)", tone: "rose" },
      { label: "Net Retention", value: "54.5%", tone: "emerald" },
    ],
  },
  {
    id: "coach",
    step: "03",
    label: "AI Coach",
    title: "Grounded guidance with one-tap confirmation",
    caption:
      "Stream context-aware coaching tied directly to your category limits and Health pillars, or switch to Silent Storage to parse entries rapidly.",
    accent: "precision",
    metrics: [
      { label: "Food Pace", value: "76% of ৳28k cap", tone: "primary" },
      { label: "Emergency Runway", value: "5.1 months", tone: "emerald" },
      { label: "Confirm Guard", value: "Zero auto-writes", tone: "emerald" },
    ],
  },
];

function ScenePreviewCanvas({
  scene,
  enabled,
}: {
  scene: TourScene;
  enabled: boolean;
}) {
  return (
    <div className="ea-surface-elevated rounded-[var(--ea-radius-lg)] p-5 sm:p-7 space-y-5">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--ea-divider)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-primary/12 text-[var(--ea-primary-text)] font-heading text-xs font-bold tabular-nums">
            {scene.step}
          </span>
          <div>
            <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{scene.label}</p>
            <p className="text-[11px] text-[var(--ea-ink-muted)]">Live Workspace Preview</p>
          </div>
        </div>
        <Badge tone="emerald">BDT · Live Sync</Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {scene.metrics.map((m, idx) => (
          <motion.div
            key={m.label}
            initial={enabled ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={enabled ? { ...SPRINGS.smooth, delay: idx * MOTION.stagger.illustration } : INSTANT_TRANSITION}
            className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 space-y-1"
          >
            <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
              {m.label}
            </span>
            <p
              className={cn(
                "font-heading text-base font-bold tabular-nums",
                m.tone === "emerald"
                  ? "text-[var(--ea-emerald-text)]"
                  : m.tone === "rose"
                    ? "text-[var(--ea-rose-text)]"
                    : "text-[var(--ea-primary-text)]"
              )}
            >
              {m.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Distinct schematic visual per scene (GPU transform scaleY / cascade) */}
      {scene.id === "dashboard" ? (
        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-3">
          <div className="flex justify-between text-xs text-[var(--ea-ink-muted)]">
            <span>Net Worth Trajectory (12M)</span>
            <span className="text-[var(--ea-emerald-text)] font-semibold">+5.8% MoM</span>
          </div>
          <div className="grid grid-cols-8 gap-2 items-end h-24 pt-2">
            {[42, 48, 53, 60, 64, 71, 79, 88].map((h, i) => (
              <div key={i} className="h-full flex items-end">
                <motion.div
                  initial={enabled ? { scaleY: 0 } : false}
                  animate={{ scaleY: 1 }}
                  transition={enabled ? { ...SPRINGS.smooth, delay: i * MOTION.stagger.barStep } : INSTANT_TRANSITION}
                  style={{ height: `${h}%`, transformOrigin: "bottom center" }}
                  className="w-full rounded-t-[var(--ea-radius-sm)] bg-gradient-to-t from-[var(--color-primary)] via-[var(--ea-gold)] to-[var(--color-accent-emerald)]"
                />
              </div>
            ))}
          </div>
        </div>
      ) : scene.id === "mymonth" ? (
        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 grid grid-cols-7 gap-2">
          {Array.from({ length: 14 }, (_, i) => {
            const hasIn = i === 0 || i === 13;
            const hasOut = i % 2 === 1;
            const row = Math.floor(i / 7);
            const col = i % 7;
            return (
              <motion.div
                key={i}
                initial={enabled ? { opacity: 0, scale: 0.9 } : false}
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  enabled
                    ? { ...SPRINGS.snappy, delay: (row + col) * (MOTION.stagger.microBarStep * 2) }
                    : INSTANT_TRANSITION
                }
                className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 p-2 space-y-1.5"
              >
                <span className="block text-[10px] font-bold tabular-nums text-[var(--ea-ink)]">
                  {i + 1}
                </span>
                <div className="h-[3px] w-full rounded-full overflow-hidden flex bg-[var(--ea-surface)]">
                  {hasIn ? <span className="h-full flex-1 bg-accent-emerald" /> : null}
                  {hasOut ? <span className="h-full flex-1 bg-accent-rose" /> : null}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ea-primary-text)]">
              Budgets Linked
            </span>
            <span className="rounded-[var(--radius-pill)] border border-accent-emerald/25 bg-accent-emerald/10 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ea-emerald-text)]">
              Health Score: 88
            </span>
          </div>
          <p className="leading-relaxed text-[var(--ea-ink-secondary)]">
            Food utilization sits at{" "}
            <strong className="text-[var(--ea-ink)]">
              <Money value={21400} currency="BDT" decimals={0} /> /{" "}
              <Money value={28000} currency="BDT" decimals={0} />
            </strong>{" "}
            with 8 days remaining. Holding dining discretionary under{" "}
            <Money value={1200} currency="BDT" decimals={0} /> keeps your 5.1-month emergency runway intact.
          </p>
        </div>
      )}
    </div>
  );
}

export function ScrollPinnedTour() {
  const { enabled } = useMotionSafe();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!enabled) return;
    if (latest < 0.34) setActiveIdx(0);
    else if (latest < 0.68) setActiveIdx(1);
    else setActiveIdx(2);
  });

  const activeScene = TOUR_SCENES[activeIdx];

  return (
    <section id="tour" className="border-t border-[var(--ea-divider)]">
      {/* Mobile + Reduced Motion Fallback: clean stacked cards */}
      <div className={cn("mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-8", enabled && "lg:hidden")}>
        <div className="space-y-2 max-w-2xl">
          <p className="ea-eyebrow text-[var(--ea-primary-text)]">Interactive Tour</p>
          <h2 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ea-ink)]">
            Three surfaces working as one{" "}
            <span className="font-display italic font-medium text-[var(--ea-primary-text)]">ledger.</span>
          </h2>
        </div>

        <div className="space-y-6">
          {TOUR_SCENES.map((scene) => (
            <div key={scene.id} className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[var(--ea-primary-text)] tabular-nums">
                  {scene.step} · {scene.label}
                </p>
                <h3 className="font-heading text-xl font-semibold text-[var(--ea-ink)]">{scene.title}</h3>
                <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed">{scene.caption}</p>
              </div>
              <ScenePreviewCanvas scene={scene} enabled={enabled} />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Scroll-Pinned 100vh Stage */}
      {enabled ? (
        <div ref={containerRef} className="hidden lg:block relative min-h-[220vh]">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] flex items-center">
            <div className="mx-auto w-full max-w-7xl px-6 grid grid-cols-12 gap-10 items-center">
              <div className="col-span-5 space-y-6">
                <div className="space-y-2">
                  <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                    Interactive Tour
                  </p>
                  <h2 className="font-heading text-3xl xl:text-4xl font-semibold tracking-tight text-[var(--ea-ink)]">
                    <SplitRevealHeading
                      as="span"
                      text="Three surfaces working as one"
                      className="inline"
                    />{" "}
                    <span className="font-display italic font-medium text-[var(--ea-primary-text)]">
                      ledger.
                    </span>
                  </h2>
                </div>

                {/* Continuous scroll-linked Progress Rail + Selectable Captions */}
                <div className="space-y-2.5 pl-5 relative">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-[var(--ea-divider)] overflow-hidden"
                  >
                    <motion.div
                      style={{ scaleY: scrollYProgress, transformOrigin: "top center" }}
                      className="h-full w-full rounded-full bg-gradient-to-b from-[var(--color-primary)] via-[var(--ea-gold)] to-[var(--color-accent-emerald)]"
                    />
                  </div>
                  {TOUR_SCENES.map((scene, idx) => {
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={cn(
                          "ea-focus-outline relative block w-full text-left rounded-[var(--ea-radius-md)] p-4 transition-colors duration-[var(--duration-hover)] cursor-pointer",
                          isActive
                            ? "ea-surface-hero text-[var(--ea-ink)]"
                            : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                        )}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="tour-active-rail"
                            transition={SPRINGS.liquid}
                            className="absolute -left-[22px] top-4 bottom-4 w-1.5 rounded-full bg-[linear-gradient(180deg,var(--ea-gold-bright),var(--color-primary))] shadow-[var(--ea-primary-glow)]"
                          />
                        ) : null}
                        <motion.div
                          key={isActive ? `active-meta-${scene.id}` : `idle-meta-${scene.id}`}
                          initial={isActive ? { opacity: 0, x: -4 } : false}
                          animate={{ opacity: 1, x: 0 }}
                          transition={SPRINGS.snappy}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] tabular-nums text-[var(--ea-primary-text)]">
                            {scene.step} · {scene.label}
                          </span>
                          {isActive ? <AppIcon name="arrow_forward" size={16} className="text-[var(--ea-primary-text)]" /> : null}
                        </motion.div>
                        <motion.h3
                          key={isActive ? `active-title-${scene.id}` : `idle-title-${scene.id}`}
                          initial={isActive ? { opacity: 0, y: 4 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...SPRINGS.smooth, delay: isActive ? MOTION.stagger.fast : 0 }}
                          className="font-heading text-base font-semibold mt-1"
                        >
                          {scene.title}
                        </motion.h3>
                        {isActive ? (
                          <motion.p
                            key={`active-cap-${scene.id}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...SPRINGS.smooth, delay: MOTION.stagger.cards }}
                            className="text-xs leading-relaxed text-[var(--ea-ink-secondary)] mt-1.5"
                          >
                            {scene.caption}
                          </motion.p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-7">
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={activeScene.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={SPRINGS.smooth}
                  >
                    <ScenePreviewCanvas scene={activeScene} enabled={enabled} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
