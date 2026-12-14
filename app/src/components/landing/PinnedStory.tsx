"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { CheckIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { INSTANT_TRANSITION, MOTION, SPRINGS, fadeUp, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useApp } from "@/contexts/AppContext";
import { BudgetRing } from "@/components/landing/diagrams/BudgetRing";
import { FireCurve } from "@/components/landing/diagrams/FireCurve";
import { MoneyFlow } from "@/components/landing/diagrams/MoneyFlow";
import { NetWorthLine } from "@/components/landing/diagrams/NetWorthLine";

const SCENES = [
  {
    id: "networth",
    step: "storyStepNetWorth",
    title: "storyNetWorthTitle",
    body: "storyNetWorthBody",
  },
  {
    id: "budgets",
    step: "storyStepBudgets",
    title: "storyBudgetsTitle",
    body: "storyBudgetsBody",
  },
  {
    id: "fire",
    step: "storyStepFire",
    title: "storyFireTitle",
    body: "storyFireBody",
  },
  {
    id: "trips",
    step: "storyStepTrips",
    title: "storyTripsTitle",
    body: "storyTripsBody",
  },
  {
    id: "coach",
    step: "storyStepCoach",
    title: "storyCoachTitle",
    body: "storyCoachBody",
  },
] as const;

function StoryVisual({
  id,
  active = true,
}: {
  id: (typeof SCENES)[number]["id"];
  active?: boolean;
}) {
  if (id === "networth") {
    return (
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="ea-eyebrow text-[var(--ea-ink-muted)]">Net worth</p>
            <p className="mt-1 ea-numeric text-3xl font-semibold tracking-tight text-[var(--ea-ink)]">
              <span className="ea-currency-symbol">৳</span>8.42M
            </p>
          </div>
          <span className="ea-numeric rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-positive)]">
            +12.4% YTD
          </span>
        </div>
        <NetWorthLine className="h-40 w-full" active={active} />
        <div className="grid grid-cols-3 gap-2 border-t border-[var(--ea-divider)] pt-3 text-[11px]">
          {[
            ["Assets", "৳9.6M"],
            ["Liabilities", "৳1.18M"],
            ["Runway", "5.1 mo"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[var(--ea-ink-muted)]">{label}</p>
              <p className="mt-0.5 ea-numeric font-semibold text-[var(--ea-ink)]">{value}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "budgets") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="ea-eyebrow text-[var(--ea-ink-muted)]">January pace</p>
            <p className="mt-1 text-sm font-semibold text-[var(--ea-ink)]">Envelope health</p>
          </div>
          <span className="ea-numeric rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-primary-text)]">
            76% used
          </span>
        </div>
        <BudgetRing className="mx-auto h-44 w-44" active={active} />
        <div className="space-y-2 border-t border-[var(--ea-divider)] pt-3">
          {[
            ["Housing", "৳18k / ৳20k", 0.9],
            ["Food", "৳8k / ৳12k", 0.67],
            ["Travel", "৳2k / ৳4k", 0.5],
          ].map(([label, value, pct]) => (
            <div key={String(label)} className="flex items-center gap-3 text-[11px]">
              <span className="w-16 shrink-0 text-[var(--ea-ink-muted)]">{label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--ea-surface-sunken)]">
                <span
                  className="block h-full rounded-full bg-[var(--ea-gold)]"
                  style={{ width: `${Number(pct) * 100}%` }}
                />
              </span>
              <span className="ea-numeric w-24 text-right font-medium text-[var(--ea-ink-secondary)]">{value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "fire") {
    return (
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="ea-eyebrow text-[var(--ea-ink-muted)]">FIRE trajectory</p>
            <p className="mt-1 ea-numeric text-3xl font-semibold tracking-tight text-[var(--ea-ink)]">2041</p>
          </div>
          <span className="ea-numeric rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-positive)]">
            96% confidence
          </span>
        </div>
        <FireCurve className="h-40 w-full" active={active} />
        <div className="grid grid-cols-3 gap-2 border-t border-[var(--ea-divider)] pt-3 text-[11px]">
          {[
            ["Target", "৳3.2Cr"],
            ["Monthly", "৳42k"],
            ["Withdrawal", "4.0%"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[var(--ea-ink-muted)]">{label}</p>
              <p className="mt-0.5 ea-numeric font-semibold text-[var(--ea-ink)]">{value}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "trips") {
    return (
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="ea-eyebrow text-[var(--ea-ink-muted)]">Cox&apos;s Bazar trip</p>
            <p className="mt-1 ea-numeric text-3xl font-semibold tracking-tight text-[var(--ea-ink)]">
              <span className="ea-currency-symbol">৳</span>42.5k
            </p>
          </div>
          <span className="rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-ink-secondary)]">
            4 members
          </span>
        </div>
        <MoneyFlow className="h-44 w-full" active={active} />
        <div className="flex items-center justify-between gap-3 border-t border-[var(--ea-divider)] pt-3 text-[11px]">
          <span className="text-[var(--ea-ink-muted)]">Settlement path</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ea-positive)]">
            <CheckIcon className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
            Balanced to the Taka
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 border-b border-[var(--ea-divider)] pb-3">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)]">
          <SparklesIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold text-[var(--ea-ink)]">AI financial coach</p>
          <p className="text-[10px] text-[var(--ea-ink-muted)]">Grounded in your ledger</p>
        </div>
      </div>
      <div className="space-y-2.5">
        <div className="ml-auto max-w-[86%] rounded-[var(--ea-radius-md)] bg-[var(--ea-surface-2)] px-3.5 py-2.5 text-xs text-[var(--ea-ink)]">
          Can I afford a ৳12k course this month?
        </div>
        <div className="max-w-[92%] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
          Yes — food has ৳3.8k of headroom and your emergency runway stays above five months. I can stage the entry
          for your confirmation.
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[10px] font-semibold text-[var(--ea-ink-secondary)]">
            <CheckIcon className="h-3 w-3" strokeWidth={2} aria-hidden="true" /> Confirm write
          </span>
          <span className="text-[10px] text-[var(--ea-ink-muted)]">No silent edits</span>
        </div>
      </div>
    </div>
  );
}

function StoryCopy({
  scene,
  compact = false,
}: {
  scene: (typeof SCENES)[number];
  compact?: boolean;
}) {
  const { t } = useApp();
  return (
    <div className="space-y-2.5">
      {!compact && <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t(`landing.${scene.step}`)}</p>}
      <h3 className="ea-display text-[clamp(1.5rem,1.9vw,2.15rem)] font-semibold leading-[1.14] text-[var(--ea-ink)]">
        {t(`landing.${scene.title}`)}
      </h3>
      <p className="max-w-[46ch] text-sm leading-relaxed text-[var(--ea-ink-secondary)]">{t(`landing.${scene.body}`)}</p>
    </div>
  );
}

function PinnedScene({
  scene,
  index,
  total,
  active,
  progress,
  enabled,
}: {
  scene: (typeof SCENES)[number];
  index: number;
  total: number;
  active: boolean;
  progress: MotionValue<number>;
  enabled: boolean;
}) {
  const start = index === 0 ? 0 : Math.max(0, (index - 0.35) / total);
  const center = index === 0 ? 0 : (index + 0.35) / total;
  const end = Math.min(1, (index + 1.1) / total);
  const scrollY = useTransform(progress, [start, center, end], index === 0 ? [0, 0, -14] : [16, 0, -14]);

  return (
    <motion.div
      initial={false}
      animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.985 }}
      transition={enabled ? { duration: 0.4, ease: MOTION.easings.emphasized } : INSTANT_TRANSITION}
      aria-hidden={!active}
      className="absolute inset-0 flex items-center"
      style={{ y: enabled ? scrollY : 0, pointerEvents: active ? "auto" : "none" }}
    >
      <div className="flex min-h-[440px] w-full flex-col justify-center rounded-[var(--ea-radius-hero)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-6 shadow-[var(--ea-elev-3)] sm:p-7">
        <StoryVisual id={scene.id} active={active} />
      </div>
    </motion.div>
  );
}

export function PinnedStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const { enabled } = useMotionSafe();
  const { t } = useApp();
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next = Math.min(SCENES.length - 1, Math.max(0, Math.floor(latest * SCENES.length)));
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  });

  const progressScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  function jumpToScene(idx: number) {
    const el = sectionRef.current;
    if (!el || typeof window === "undefined") {
      activeRef.current = idx;
      setActive(idx);
      return;
    }
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetFraction = idx === 0 ? 0 : (idx + 0.12) / SCENES.length;
    const top = el.offsetTop + maxScroll * targetFraction;
    window.scrollTo({ top, behavior: enabled ? "smooth" : "auto" });
  }

  return (
    <section
      ref={sectionRef}
      id="story"
      aria-label={t("landing.storyEyebrow")}
      className="relative hidden lg:block border-t border-[var(--ea-divider)]"
      style={{ height: "420vh" }}
    >
      <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-10 px-6 py-16">
          <div className="col-span-5 space-y-6">
            <motion.div
              variants={fadeUp}
              initial={enabled ? "hidden" : false}
              whileInView="visible"
              viewport={MOTION.viewport.standard}
              className="space-y-3"
            >
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.storyEyebrow")}</p>
              <h2 className="text-[clamp(2.1rem,2.6vw,3.2rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--ea-ink)]">
                <span className="ea-display font-semibold">{t("landing.storyHeadlinePrefix")}</span>{" "}
                <span className="ea-display font-semibold text-[var(--ea-primary-text)]">
                  {t("landing.storyHeadlineAccent")}
                </span>
              </h2>
            </motion.div>

            <ol className="space-y-2.5">
              {SCENES.map((scene, idx) => {
                const isActive = idx === active;
                return (
                  <li key={scene.id}>
                    <button
                      type="button"
                      onClick={() => jumpToScene(idx)}
                      aria-current={isActive ? "step" : undefined}
                      className="ea-focus-outline flex w-full items-center gap-3 rounded-[var(--ea-radius-sm)] py-0.5 text-left cursor-pointer"
                    >
                      <span
                        className={cn(
                          "ea-numeric inline-flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold transition-colors duration-200",
                          isActive
                            ? "border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)]"
                            : "border-[var(--ea-border)] text-[var(--ea-ink-muted)]"
                        )}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold transition-colors duration-200",
                          isActive ? "text-[var(--ea-ink)]" : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink-secondary)]"
                        )}
                      >
                        {t(`landing.${scene.step}`)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="relative min-h-[172px]">
              {SCENES.map((scene, idx) => {
                const isActive = idx === active;
                return (
                  <motion.div
                    key={scene.id}
                    initial={false}
                    animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 12 }}
                    transition={enabled ? { duration: 0.4, ease: MOTION.easings.emphasized } : INSTANT_TRANSITION}
                    aria-hidden={!isActive}
                    className="absolute inset-x-0 top-0"
                    style={{ pointerEvents: isActive ? "auto" : "none" }}
                  >
                    <StoryCopy scene={scene} compact />
                  </motion.div>
                );
              })}
            </div>

            <div className="h-px w-full overflow-hidden bg-[var(--ea-divider)]">
              <motion.div
                className="h-full origin-left bg-[var(--ea-gold)]"
                style={enabled ? { scaleX: progressScale } : { scaleX: (active + 1) / SCENES.length }}
              />
            </div>
          </div>

          <div className="relative col-span-7 h-[560px]">
            {SCENES.map((scene, idx) => (
              <PinnedScene
                key={scene.id}
                scene={scene}
                index={idx}
                total={SCENES.length}
                active={idx === active}
                progress={scrollYProgress}
                enabled={enabled}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function StackedStory() {
  const { enabled } = useMotionSafe();
  const { t } = useApp();

  return (
    <section
      id="story-mobile"
      aria-label={t("landing.storyEyebrow")}
      className="border-t border-[var(--ea-divider)] px-4 py-14 sm:px-6 lg:hidden"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="space-y-2">
          <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.storyEyebrow")}</p>
          <h2 className="ea-display text-[clamp(1.8rem,5vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--ea-ink)]">
            {t("landing.storyHeadlinePrefix")}{" "}
            <span className="text-[var(--ea-primary-text)]">{t("landing.storyHeadlineAccent")}</span>
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ea-ink-secondary)]">{t("landing.storySub")}</p>
        </div>
        {SCENES.map((scene, idx) => (
          <motion.div
            key={scene.id}
            variants={fadeUp}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            viewport={MOTION.viewport.standard}
            transition={enabled ? { ...SPRINGS.smooth, delay: idx * 0.04 } : undefined}
            className="rounded-[var(--ea-radius-lg)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-5 shadow-[var(--ea-elev-1)]"
          >
            <StoryCopy scene={scene} compact />
            <div className="mt-5 border-t border-[var(--ea-divider)] pt-5">
              <StoryVisual id={scene.id} />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
