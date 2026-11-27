"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CHART_EASE } from "@/lib/chart-motion";
import { drawIn, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { TrustSchematicMark } from "@/components/illustrations";
import { FeatureCard3D } from "@/components/landing/FeatureCard3D";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { useTactileProps } from "@/components/ui/motion-primitives";

export function BentoCapabilities() {
  const { enabled, variants } = useMotionSafe();
  const chipMotion = useTactileProps("chip");
  const [calendarFlipped, setCalendarFlipped] = useState(false);
  const [fireSavings, setFireSavings] = useState(45000);
  const [settleStep, setSettleStep] = useState<0 | 1>(0);

  const projectedFireAge = Math.max(
    36,
    Math.round(54 - (fireSavings / 10000) * 1.9)
  );
  const fireEndY = Math.max(12, Math.round(78 - ((fireSavings - 15000) / 85000) * 58));
  const fireCurve = `M 8,74 C 68,68 134,54 196,42 S 266,${fireEndY + 10} 312,${fireEndY}`;

  return (
    <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12 lg:auto-rows-[minmax(196px,auto)]">
      {/* 1. Wide (8 cols): BDT Budgets & Spending Trend */}
      <FeatureCard3D delay={0.02} elevated className="lg:col-span-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center h-full">
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="taka" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                BDT Budgets &amp; Cash Velocity
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              Category guardrails tied directly to daily spend
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Monitor groceries, rent, utilities, and multi-currency card spend against monthly BDT caps with instant rollover toggles and pace warnings.
            </p>
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs tabular-nums">
                <span className="font-semibold text-[var(--ea-ink)]">Food &amp; Groceries</span>
                <span className="text-[var(--ea-ink-secondary)]">
                  <Money value={21400} currency="BDT" decimals={0} /> /{" "}
                  <Money value={28000} currency="BDT" decimals={0} />
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--ea-surface)] overflow-hidden border border-[var(--ea-border)]">
                <motion.div
                  initial={enabled ? { scaleX: 0 } : false}
                  whileInView={{ scaleX: 0.76 }}
                  viewport={MOTION.viewport.standard}
                  transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full rounded-full bg-primary"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ea-ink-muted)]">
              <span>12-Month Spend vs Limit</span>
              <span className="text-[var(--ea-emerald-text)] tabular-nums">−8.4% MoM</span>
            </div>
            <svg viewBox="0 0 280 96" className="w-full h-24" aria-hidden="true">
              <line x1="0" y1="24" x2="280" y2="24" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="54" x2="280" y2="54" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="82" x2="280" y2="82" stroke="var(--ea-grid-line)" />
              <line
                x1="0"
                y1="38"
                x2="280"
                y2="38"
                stroke="var(--color-accent-amber)"
                strokeDasharray="4 4"
                strokeOpacity="0.6"
              />
              <motion.path
                d="M 10,74 L 54,58 L 98,64 L 142,42 L 186,48 L 230,31 L 270,34"
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                variants={variants(drawIn)}
                initial={enabled ? "hidden" : false}
                whileInView={enabled ? "visible" : { pathLength: 1, opacity: 1 }}
                viewport={MOTION.viewport.standard}
              />
            </svg>
          </div>
        </div>
      </FeatureCard3D>

      {/* 2. Tall Vertical Card (4 cols × 2 rows): Interactive My Month Matrix */}
      <FeatureCard3D delay={0.06} className="lg:col-span-4 lg:row-span-2">
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                Daily Calendar Grid
              </span>
              <TrustSchematicMark kind="local" className="text-[var(--ea-primary-text)]" />
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              My Month
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Every day displays inflows, outflows, and a 3px cash-ratio bar before expanding the day drawer with full inline editing.
            </p>
          </div>

          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/55 p-3.5 grid grid-cols-7 gap-1.5" aria-hidden="true">
            {Array.from({ length: 14 }, (_, idx) => {
              const hasIn = idx === 2 || idx === 9;
              const hasOut = idx % 2 === 1;
              return (
                <div
                  key={idx}
                  className={cn(
                    "rounded-[var(--ea-radius-sm)] border px-1.5 py-1.5 text-center space-y-1",
                    idx === 10
                      ? "border-primary/40 bg-primary/10"
                      : "border-[var(--ea-border)] bg-[var(--ea-surface)]"
                  )}
                >
                  <span className="block text-[10px] font-bold tabular-nums text-[var(--ea-ink)]">
                    {idx + 5}
                  </span>
                  <span className="block h-[3px] w-full rounded-full bg-[var(--ea-surface-2)] overflow-hidden">
                    {hasIn ? (
                      <span className="block h-full w-full bg-accent-emerald" />
                    ) : hasOut ? (
                      <span className="block h-full w-full bg-accent-rose" />
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>

          <motion.button
            type="button"
            {...chipMotion}
            onClick={() => setCalendarFlipped((v) => !v)}
            className="w-full text-left rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/70 p-4 space-y-2.5 cursor-pointer hover:border-[var(--ea-border-interactive)] transition-colors focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold tabular-nums text-[var(--ea-ink)]">15 Nov · Click to inspect</span>
              <AppIcon name="swap_horiz" size={16} className="text-[var(--ea-primary-text)]" />
            </div>
            {calendarFlipped ? (
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[var(--ea-emerald-text)] tabular-nums">
                  +<Money value={42000} currency="BDT" decimals={0} /> · Advisory Retainer
                </p>
                <p className="font-semibold text-[var(--ea-rose-text)] tabular-nums">
                  −<Money value={4250} currency="BDT" decimals={0} /> · Unimart Groceries
                </p>
              </div>
            ) : (
              <div className="space-y-1 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[var(--ea-emerald-text)] font-semibold">
                    +<Money value={42000} currency="BDT" compact />
                  </span>
                  <span className="text-[var(--ea-rose-text)] font-semibold">
                    −<Money value={4250} currency="BDT" compact />
                  </span>
                </div>
                <div className="h-[4px] w-full rounded-full overflow-hidden flex bg-[var(--ea-surface)]">
                  <span style={{ width: "89%" }} className="h-full bg-accent-emerald" />
                  <span style={{ width: "11%" }} className="h-full bg-accent-rose" />
                </div>
              </div>
            )}
          </motion.button>
        </div>
      </FeatureCard3D>

      {/* 3. Narrow Left-Mid (4 cols): Grounded AI Coach & Gemini Vision */}
      <FeatureCard3D delay={0.1} className="lg:col-span-4">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                BYOK Intelligence
              </span>
              <TrustSchematicMark kind="ai" className="text-[var(--ea-primary-text)]" />
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              Gemini Vision &amp; AI Coach
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Scan paper receipts or ask budget questions grounded in your actual balances.
            </p>
          </div>

          <div className="space-y-2 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3 text-xs">
            <div className="ml-auto max-w-[85%] rounded-[var(--radius-control)] bg-primary px-3 py-2 text-white">
              Scanned Unimart · <Money value={2850} currency="BDT" decimals={0} />
            </div>
            <div className="mr-auto max-w-[90%] rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 py-2 text-[var(--ea-ink)] flex items-center gap-2">
              <span className="truncate">Categorized under Food (82% of cap)</span>
            </div>
          </div>
        </div>
      </FeatureCard3D>

      {/* 4. Narrow Mid-Center (4 cols): Passkey / FIDO2 Scanning Shield */}
      <FeatureCard3D delay={0.14} className="lg:col-span-4">
        <div className="flex items-center justify-between gap-4 h-full">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="vault" className="text-[var(--ea-emerald-text)]" />
              <span className="ea-eyebrow text-[var(--ea-emerald-text)]">
                Cryptographic Vault
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              Passkeys &amp; AES-256-GCM
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              WebAuthn FIDO2 passkeys, 6-digit authenticators, and authenticated field encryption.
            </p>
          </div>

          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] overflow-hidden">
            <AppIcon name="verified_user" size={24} className="text-[var(--ea-primary-text)] relative z-10" />
            {enabled ? (
              <motion.div
                aria-hidden="true"
                animate={{ y: [-26, 26, -26] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: MOTION.easings.standard }}
                className="absolute inset-x-2 h-px bg-gradient-to-r from-transparent via-accent-emerald to-transparent opacity-80"
              />
            ) : null}
          </div>
        </div>
      </FeatureCard3D>

      {/* 5. Wide Bottom-Left (7 cols): Interactive FIRE Curve Slider */}
      <FeatureCard3D delay={0.18} className="lg:col-span-7">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center h-full">
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="fx" className="text-[var(--ea-emerald-text)]" />
              <span className="ea-eyebrow text-[var(--ea-emerald-text)]">
                Client Simulation
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              Interactive FIRE Horizon Modeling
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Stress-test Lean, Regular, and Fat FIRE timelines instantaneously without waiting on server round-trips.
            </p>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <label htmlFor="landing-fire-slider" className="font-semibold text-[var(--ea-ink)]">
                  Savings: <Money value={fireSavings} currency="BDT" decimals={0} />
                </label>
                <span className="font-bold text-[var(--ea-emerald-text)]">
                  Age {projectedFireAge}
                </span>
              </div>
              <input
                id="landing-fire-slider"
                type="range"
                min={15000}
                max={100000}
                step={5000}
                value={fireSavings}
                onChange={(e) => setFireSavings(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="md:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-4 space-y-2">
            <div className="flex justify-between text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
              <span>Compounding Curve</span>
              <span className="text-[var(--ea-ink)] font-semibold">9% annual return</span>
            </div>
            <svg viewBox="0 0 320 84" className="w-full h-24" aria-hidden="true">
              <line x1="0" y1="22" x2="320" y2="22" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="52" x2="320" y2="52" stroke="var(--ea-grid-line)" />
              <line
                x1="0"
                y1="28"
                x2="320"
                y2="28"
                stroke="var(--color-accent-emerald)"
                strokeDasharray="4 4"
                strokeOpacity="0.45"
              />
              <motion.path
                d={fireCurve}
                fill="none"
                stroke="var(--color-accent-emerald)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={enabled ? { pathLength: 0.2 } : false}
                animate={{ pathLength: 1 }}
                transition={enabled ? { duration: 0.55, ease: CHART_EASE } : INSTANT_TRANSITION}
              />
            </svg>
          </div>
        </div>
      </FeatureCard3D>

      {/* 6. Medium Bottom-Right (5 cols): Bill Splits & SSE Trip Ledgers */}
      <FeatureCard3D delay={0.22} className="lg:col-span-5">
        <div className="flex flex-col justify-between gap-4 h-full">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <TrustSchematicMark kind="fido" className="text-[var(--ea-primary-text)]" />
                <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                  Shared Workspaces
                </span>
              </div>
              <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                Bill Splits &amp; Trip Ledgers
              </h3>
              <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
                Minimal settlement transfers across equal, percentage, or custom Taka shares with live SSE sync.
              </p>
            </div>
            <motion.button
              type="button"
              {...chipMotion}
              onClick={() => setSettleStep((s) => (s === 0 ? 1 : 0))}
              className="shrink-0 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer"
            >
              {settleStep === 0 ? "Settle" : "Reset"}
            </motion.button>
          </div>

          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[var(--ea-ink)]">Tariq</span>
              <AppIcon name="arrow_forward" size={16} className="text-[var(--ea-ink-muted)]" />
              <span className="font-semibold text-[var(--ea-ink)]">Nadia</span>
              <span className="truncate text-[var(--ea-ink-muted)]">· Cox’s Bazar</span>
            </div>
            <span
              className={cn(
                "rounded-[var(--radius-pill)] px-2.5 py-0.5 font-semibold tabular-nums",
                settleStep === 1
                  ? "bg-accent-emerald/15 text-[var(--ea-emerald-text)]"
                  : "bg-accent-amber/15 text-[var(--ea-amber-text)]"
              )}
            >
              {settleStep === 1 ? (
                <>
                  Settled · <Money value={0} currency="BDT" decimals={0} />
                </>
              ) : (
                <>
                  <Money value={1450} currency="BDT" decimals={0} /> due
                </>
              )}
            </span>
          </div>
        </div>
      </FeatureCard3D>
    </div>
  );
}
