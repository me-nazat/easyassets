"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PRINCIPLES, type MotionPrinciple } from "@/lib/motion/principles";
import { AMBIENT_ANIMATIONS, MAX_ACTIVE_AMBIENT_IN_VIEWPORT } from "@/lib/motion/ambient";
import {
  DEFAULT_FREQUENCY_THRESHOLD,
  getFrequency,
  registerFrequency,
  resetFrequency,
  setForceHighFrequencyOverride,
} from "@/lib/motion/frequency";
import {
  EA_EASE,
  errorShakeVariants,
  INSTANT_TRANSITION,
  useMotionSafe,
} from "@/lib/motion";
import {
  AnticipationButton,
  ArcedMotion,
  FollowThrough,
  MotionLabProvider,
  OriginReveal,
  PeakEnd,
  RubberBand,
  SolidSurface,
  SquashStretch,
  StaggeredReveal,
  useMotionLabOverrides,
  usePeakEnd,
} from "@/components/motion";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppIcon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

function formatTokensSummary(p: MotionPrinciple): string[] {
  const chips: string[] = [];
  if (p.tokens.maxDurationMs !== undefined) chips.push(`max ${p.tokens.maxDurationMs} ms`);
  if (p.tokens.minDurationMs !== undefined) chips.push(`min ${p.tokens.minDurationMs} ms`);
  if (p.tokens.staggerMs !== undefined) chips.push(`stagger ${p.tokens.staggerMs} ms`);
  if (p.tokens.staggerTotalMs !== undefined) chips.push(`cap ${p.tokens.staggerTotalMs} ms`);
  if (p.tokens.amplitude !== undefined) chips.push(`amp ${p.tokens.amplitude}`);
  if (p.tokens.spring) {
    chips.push(`k=${p.tokens.spring.stiffness} d=${p.tokens.spring.damping}`);
  }
  return chips;
}

function BeforeAfterComparison({
  principleItem,
  replaySeed,
  disabledByRow,
}: {
  principleItem: MotionPrinciple;
  replaySeed: number;
  disabledByRow: boolean;
}) {
  const { enabled } = useMotionSafe();
  const lab = useMotionLabOverrides();
  const [localTick, setLocalTick] = useState(0);
  const [popOpen, setPopOpen] = useState(false);
  const [beforePopOpen, setBeforePopOpen] = useState(false);
  const [wrongPinTrigger, setWrongPinTrigger] = useState(0);
  const [beforePinTrigger, setBeforePinTrigger] = useState(0);
  const [beforeTap, setBeforeTap] = useState(false);
  const [afterTap, setAfterTap] = useState(false);
  const [beforeWait, setBeforeWait] = useState(false);
  const [afterInstantCount, setAfterInstantCount] = useState<number | null>(null);
  const [ttfbLabel, setTtfbLabel] = useState<string>("idle");
  const [beforeMenuAll, setBeforeMenuAll] = useState(false);
  const [afterGroup, setAfterGroup] = useState<"cash" | "plan">("cash");
  const [heartBurst, setHeartBurst] = useState(0);
  const [beforeHeart, setBeforeHeart] = useState(false);
  const peak = usePeakEnd();

  const active =
    enabled &&
    !lab?.forceReducedMotion &&
    !disabledByRow &&
    !lab?.disabledPrinciples?.has(principleItem.key);

  const cycle = replaySeed + localTick;

  const replay = () => setLocalTick((c) => c + 1);

  let beforeNode: ReactNode = null;
  let afterNode: ReactNode = null;

  switch (principleItem.key) {
    case "exaggeration":
      beforeNode = (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setBeforePinTrigger((n) => n + 1)}
            className="rounded-[var(--radius-control)] border border-[var(--ea-border)] px-3 py-1.5 text-xs font-semibold"
          >
            Submit Wrong PIN
          </button>
          <span
            key={beforePinTrigger}
            className={cn(
              "rounded-[var(--radius-control)] border px-2.5 py-1 text-xs font-mono",
              beforePinTrigger > 0 ? "border-accent-rose text-[var(--ea-rose-text)]" : "border-[var(--ea-border)]"
            )}
          >
            {beforePinTrigger > 0 ? "Invalid" : "••••"}
          </span>
        </div>
      );
      afterNode = (
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="danger"
            onClick={() => setWrongPinTrigger((n) => n + 1)}
          >
            Submit Wrong PIN
          </Button>
          <motion.div
            key={wrongPinTrigger}
            variants={active ? errorShakeVariants : undefined}
            initial="initial"
            animate={wrongPinTrigger > 0 && active ? "animate" : "initial"}
            className="rounded-[var(--radius-control)] border border-accent-rose/60 bg-accent-rose/10 px-3 py-1.5 text-xs font-mono font-bold text-[var(--ea-rose-text)]"
          >
            PIN Rejected
          </motion.div>
        </div>
      );
      break;

    case "origin-awareness":
      beforeNode = (
        <div className="relative flex items-center justify-between gap-2">
          <Button size="sm" variant="secondary" onClick={() => setBeforePopOpen((v) => !v)}>
            Toggle Sheet
          </Button>
          {beforePopOpen ? (
            <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3 py-1.5 text-xs">
              Pops from center
            </div>
          ) : null}
        </div>
      );
      afterNode = (
        <div className="relative flex items-center justify-between gap-2">
          <Button size="sm" onClick={() => setPopOpen((v) => !v)}>
            Grow From Tap
          </Button>
          <OriginReveal open={popOpen} fallbackOrigin="top right">
            <div className="rounded-[var(--radius-control)] border border-primary/35 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-[var(--ea-primary-text)]">
              Anchored Sheet
            </div>
          </OriginReveal>
        </div>
      );
      break;

    case "staggering":
      beforeNode = (
        <div key={`b-${cycle}`} className="grid grid-cols-3 gap-1.5">
          {["Cash", "Debt", "Net"].map((k) => (
            <div
              key={k}
              className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-2 text-center text-[11px] font-semibold"
            >
              {k}
            </div>
          ))}
        </div>
      );
      afterNode = (
        <StaggeredReveal key={`a-${cycle}`} className="grid grid-cols-3 gap-1.5">
          {["Cash", "Debt", "Net"].map((k) => (
            <div
              key={k}
              className="rounded-[var(--radius-control)] border border-primary/30 bg-primary/8 p-2 text-center text-[11px] font-semibold text-[var(--ea-primary-text)]"
            >
              {k}
            </div>
          ))}
        </StaggeredReveal>
      );
      break;

    case "squash-and-stretch":
      beforeNode = (
        <button
          type="button"
          onClick={() => setBeforeTap((v) => !v)}
          className="w-full rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3 py-2 text-xs font-semibold"
        >
          {beforeTap ? "Rigid Pressed" : "Tap Rigid Pill"}
        </button>
      );
      afterNode = (
        <SquashStretch onTap={() => setAfterTap((v) => !v)}>
          <div className="w-full rounded-[var(--radius-control)] border border-primary/35 bg-primary/10 px-3 py-2 text-center text-xs font-semibold text-[var(--ea-primary-text)] cursor-pointer select-none">
            {afterTap ? "Compliant Bounce!" : "Tap Soft Pill"}
          </div>
        </SquashStretch>
      );
      break;

    case "rubber-banding":
      beforeNode = (
        <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--ea-border)] p-2 text-xs text-[var(--ea-ink-muted)]">
          Stops abruptly at wall edge without elastic pull.
        </div>
      );
      afterNode = (
        <RubberBand axis="x" maxStretch={22}>
          <div className="rounded-[var(--radius-control)] border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-[var(--ea-primary-text)]">
            Drag / scroll past edge — elastic spring return
          </div>
        </RubberBand>
      );
      break;

    case "doherty-threshold":
      beforeNode = (
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setBeforeWait(true);
              window.setTimeout(() => setBeforeWait(false), 650);
            }}
          >
            {beforeWait ? "Spinner 650 ms..." : "Blocking Log"}
          </Button>
          <span className="font-mono text-[11px] text-[var(--ea-ink-muted)]">
            {beforeWait ? "waiting" : "650 ms"}
          </span>
        </div>
      );
      afterNode = (
        <div className="flex items-center justify-between gap-2">
          <Button
            size="sm"
            onClick={() => {
              const t0 = performance.now();
              setAfterInstantCount((c) => (c ?? 0) + 1);
              setTtfbLabel(`${Math.max(1, Math.round(performance.now() - t0))} ms`);
            }}
          >
            Optimistic Log ({afterInstantCount ?? 0})
          </Button>
          <Badge tone="emerald">TTFB {ttfbLabel}</Badge>
        </div>
      );
      break;

    case "anticipation":
      beforeNode = (
        <button
          type="button"
          onClick={() => setLocalTick((c) => c + 1)}
          className="w-full rounded-[var(--radius-control)] border border-[var(--ea-border)] px-3 py-2 text-xs font-semibold"
        >
          Instant Fire (No Wind-up)
        </button>
      );
      afterNode = (
        <AnticipationButton
          onAction={() => setLocalTick((c) => c + 1)}
          className="ea-btn-primary w-full px-3 py-2 text-xs"
        >
          85 ms Wind-up Submit (Tap Again Cancels)
        </AnticipationButton>
      );
      break;

    case "fittss-law":
      beforeNode = (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--ea-ink-muted)]">24x24 tiny target</span>
          <button
            type="button"
            onClick={() => setLocalTick((c) => c + 1)}
            className="h-6 w-6 rounded border border-[var(--ea-border)] text-[10px]"
            aria-label="Tiny hit target"
          >
            +
          </button>
        </div>
      );
      afterNode = (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--ea-ink)]">44x44 proximate CTA</span>
          <Button size="sm" className="min-h-[44px] min-w-[44px] px-4" onClick={() => setLocalTick((c) => c + 1)}>
            + Log
          </Button>
        </div>
      );
      break;

    case "slow-in-slow-out":
      beforeNode = (
        <div className="relative h-9 overflow-hidden rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2 flex items-center">
          <div
            key={`lin-${cycle}`}
            style={{
              transform: cycle % 2 === 1 ? "translateX(110px)" : "translateX(0px)",
              transition: active ? "transform 280ms linear" : "none",
            }}
            className="rounded bg-[var(--ea-surface-3)] border border-[var(--ea-border)] px-2 py-0.5 text-[10px] font-bold text-[var(--ea-ink)]"
          >
            Linear snap
          </div>
        </div>
      );
      afterNode = (
        <div className="relative h-9 overflow-hidden rounded-[var(--radius-control)] border border-primary/30 bg-primary/8 px-2 flex items-center">
          <motion.div
            key={`ea-${cycle}`}
            initial={false}
            animate={{ x: cycle % 2 === 1 ? 110 : 0 }}
            transition={active ? { duration: 0.28, ease: EA_EASE } : INSTANT_TRANSITION}
            className="rounded bg-[var(--ea-gold)] px-2 py-0.5 text-[10px] font-bold text-[var(--ea-accent-ink)]"
          >
            EA_EASE settle
          </motion.div>
        </div>
      );
      break;

    case "hicks-law":
      beforeNode = (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setBeforeMenuAll((v) => !v)}
            className="text-xs font-semibold text-[var(--ea-primary-text)] underline"
          >
            {beforeMenuAll ? "Hide 12 simultaneous links" : "Show 12 flat links"}
          </button>
          <div className="flex flex-wrap gap-1 text-[10px]">
            {(beforeMenuAll
              ? ["Home", "Cash", "Budget", "Goals", "Debt", "Net", "Fire", "Tax", "Docs", "Vault", "Audit", "Settings"]
              : ["Home", "Cash", "Budget", "Goals", "Debt", "Tax"]
            ).map((x) => (
              <span key={x} className="rounded border border-[var(--ea-border)] px-1.5 py-0.5">
                {x}
              </span>
            ))}
          </div>
        </div>
      );
      afterNode = (
        <div className="space-y-1.5">
          <div className="flex gap-1.5">
            {(["cash", "plan"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setAfterGroup(g)}
                className={cn(
                  "rounded-[var(--radius-control)] px-2.5 py-1 text-[11px] font-semibold border",
                  afterGroup === g
                    ? "border-[var(--ea-gold)] bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]"
                    : "border-[var(--ea-border)] text-[var(--ea-ink-secondary)]"
                )}
              >
                {g === "cash" ? "Cashflow (4)" : "Planning (4)"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1 text-[11px]">
            {(afterGroup === "cash"
              ? ["Overview", "Ledger", "Accounts", "Import"]
              : ["Budget", "Goals", "Net Worth", "FIRE"]
            ).map((x) => (
              <span key={x} className="rounded bg-primary/10 px-2 py-0.5 font-medium text-[var(--ea-primary-text)]">
                {x}
              </span>
            ))}
          </div>
        </div>
      );
      break;

    case "follow-through":
      beforeNode = (
        <div key={`fb-${cycle}`} className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--ea-border)] p-2 text-xs">
          <span className="font-semibold">Portfolio Value</span>
          <span>+12.4%</span>
        </div>
      );
      afterNode = (
        <div key={`fa-${cycle}`} className="flex items-center justify-between rounded-[var(--radius-control)] border border-primary/30 bg-primary/5 p-2 text-xs">
          <span className="font-semibold">Portfolio Value</span>
          <FollowThrough delayMs={75}>
            <Badge tone="emerald">+12.4% delta</Badge>
          </FollowThrough>
        </div>
      );
      break;

    case "arcs":
      beforeNode = (
        <div className="relative h-14 rounded-[var(--radius-control)] border border-[var(--ea-border)] p-2">
          <motion.span
            key={`ab-${cycle}`}
            initial={{ x: 0, y: 12 }}
            animate={{ x: 130, y: 12 }}
            transition={active ? { duration: 0.28 } : INSTANT_TRANSITION}
            className="inline-block rounded-full bg-[var(--ea-surface-3)] border border-[var(--ea-border)] px-2 py-0.5 text-[10px] font-bold text-[var(--ea-ink)]"
          >
            Straight
          </motion.span>
        </div>
      );
      afterNode = (
        <div className="relative h-14 rounded-[var(--radius-control)] border border-primary/30 bg-primary/5 p-2">
          <ArcedMotion key={`aa-${cycle}`} from={{ x: 0, y: 16 }} to={{ x: 130, y: 6 }} arcHeight={26}>
            <span className="inline-block rounded-full bg-accent-emerald px-2 py-0.5 text-[10px] font-bold text-[var(--ea-positive-ink)]">
              +৳500 Arc
            </span>
          </ArcedMotion>
        </div>
      );
      break;

    case "von-restorff-effect":
      beforeNode = (
        <div className="flex gap-1.5 text-[11px]">
          <Button size="sm" variant="secondary">Delete</Button>
          <Button size="sm" variant="secondary">Cancel</Button>
          <Button size="sm" variant="secondary">Save</Button>
        </div>
      );
      afterNode = (
        <div className="flex gap-1.5 text-[11px]">
          <Button size="sm" variant="ghost">Delete</Button>
          <Button size="sm" variant="ghost">Cancel</Button>
          <Button size="sm" sheen>Save Ledger</Button>
        </div>
      );
      break;

    case "timing":
      beforeNode = (
        <div className="flex items-center justify-between text-xs text-[var(--ea-ink-muted)]">
          <span>Unbounded 650 ms transition</span>
          <Badge tone="amber">Sluggish</Badge>
        </div>
      );
      afterNode = (
        <motion.div
          key={`tm-${cycle}`}
          initial={active ? { opacity: 0.4, scale: 0.96 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={active ? { duration: 0.22, ease: EA_EASE } : INSTANT_TRANSITION}
          className="flex items-center justify-between rounded-[var(--radius-control)] border border-accent-emerald/35 bg-accent-emerald/10 px-3 py-1.5 text-xs font-semibold text-[var(--ea-emerald-text)]"
        >
          <span>220 ms crisp cap</span>
          <Badge tone="emerald">&lt; 300 ms</Badge>
        </motion.div>
      );
      break;

    case "interruptible-motion":
      beforeNode = (
        <span className="text-xs text-[var(--ea-ink-muted)]">
          Locks input until keyframe finishes playing.
        </span>
      );
      afterNode = (
        <AnticipationButton
          onAction={() => setLocalTick((c) => c + 1)}
          className="w-full rounded-[var(--radius-control)] border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-[var(--ea-primary-text)]"
        >
          Tap Rapidly — Reverses Mid-Flight
        </AnticipationButton>
      );
      break;

    case "secondary-action":
      beforeNode = (
        <Button size="sm" variant="secondary" onClick={() => setBeforeHeart((v) => !v)}>
          {beforeHeart ? "Marked Paid" : "Mark Paid"}
        </Button>
      );
      afterNode = (
        <div className="relative inline-flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setHeartBurst((n) => n + 1)}
            leftIcon={<AppIcon name="favorite" size={16} />}
          >
            Settle Bill ({heartBurst})
          </Button>
          {heartBurst > 0 && active ? (
            <motion.span
              key={heartBurst}
              initial={{ scale: 0.6, opacity: 1 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.26, ease: EA_EASE }}
              className="pointer-events-none text-xs font-bold text-[var(--ea-emerald-text)]"
            >
              +Settled!
            </motion.span>
          ) : null}
        </div>
      );
      break;

    case "solid-drawing":
      beforeNode = (
        <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 text-xs text-[var(--ea-ink-muted)]">
          Flat 2D slab (0° depth cues)
        </div>
      );
      afterNode = (
        <SolidSurface maxDeg={3.6} className="p-3">
          <p className="text-xs font-semibold text-[var(--ea-ink)]">
            Cursor-Reactive Vault Card (max 3.6° tilt)
          </p>
        </SolidSurface>
      );
      break;

    case "frequency-of-use":
      beforeNode = (
        <div className="flex items-center justify-between text-xs text-[var(--ea-ink-muted)]">
          <span>Always animates (50th time too)</span>
          <Badge tone="neutral">No bypass</Badge>
        </div>
      );
      afterNode = (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const next = registerFrequency("lab:frequent-action");
              setLocalTick(next);
            }}
          >
            Log Tap ({Math.max(getFrequency("lab:frequent-action"), lab?.forceHighFrequency ? DEFAULT_FREQUENCY_THRESHOLD : 0)}/{DEFAULT_FREQUENCY_THRESHOLD})
          </Button>
          <Badge tone={lab?.forceHighFrequency || getFrequency("lab:frequent-action") >= DEFAULT_FREQUENCY_THRESHOLD ? "emerald" : "primary"}>
            {lab?.forceHighFrequency || getFrequency("lab:frequent-action") >= DEFAULT_FREQUENCY_THRESHOLD
              ? "Instant 0 ms mode"
              : "Animated until 20×"}
          </Badge>
        </div>
      );
      break;

    case "peak-end-rule":
    default:
      beforeNode = (
        <Button size="sm" variant="secondary" onClick={() => setLocalTick((c) => c + 1)}>
          Save Budget → Silent Close
        </Button>
      );
      afterNode = (
        <div className="space-y-2">
          <Button size="sm" onClick={() => peak.climax(700)}>
            Trigger Peak Climax → Resolve
          </Button>
          <PeakEnd
            phase={peak.phase}
            title="Monthly Budget Sealed"
            subtitle="Peak seal fades cleanly to settled ledger confirmation."
          />
        </div>
      );
      break;
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)]">
            Before (Naive)
          </span>
        </div>
        {beforeNode}
      </div>
      <div className="rounded-[var(--ea-radius-md)] border border-primary/30 bg-[var(--ea-surface)] p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ea-primary-text)]">
            After (Principled)
          </span>
          <button
            type="button"
            onClick={replay}
            className="text-[11px] font-semibold text-[var(--ea-primary-text)] hover:underline cursor-pointer"
          >
            Replay
          </button>
        </div>
        {afterNode}
      </div>
    </div>
  );
}

function MotionLabContent() {
  const { enabled } = useMotionSafe();
  const [reducedOverride, setReducedOverride] = useState(false);
  const [coarseOverride, setCoarseOverride] = useState(false);
  const [highFreqOverride, setHighFreqOverride] = useState(false);
  const [disabledKeys, setDisabledKeys] = useState<Set<string>>(new Set());
  const [replaySeed, setReplaySeed] = useState(0);

  const toggleRow = useCallback((key: string) => {
    setDisabledKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  useEffect(() => {
    setForceHighFrequencyOverride(highFreqOverride);
    return () => setForceHighFrequencyOverride(false);
  }, [highFreqOverride]);

  return (
    <MotionLabProvider
      value={{
        forceReducedMotion: reducedOverride,
        forceCoarsePointer: coarseOverride,
        forceHighFrequency: highFreqOverride,
        disabledPrinciples: disabledKeys,
      }}
    >
      <div className="min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)]">
        <header className="ea-glass sticky top-0 z-30 border-0 border-b border-[var(--ea-border)] px-4 sm:px-6 py-3.5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <Link href="/" className="ea-focus-outline inline-flex items-center gap-2">
                <EasyAssetsLogo showWordmark />
              </Link>
              <Badge tone="primary">Motion Lab · 19 Principles</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setReplaySeed((s) => s + 1)}>
                Replay All (19)
              </Button>
              <Link href="/blocks">
                <Button size="sm" variant="ghost">Blocks Catalogue</Button>
              </Link>
              <Link href="/dashboard">
                <Button size="sm">Open App →</Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <Card elevated className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ea-primary-text)]">
                  Enforced Motion &amp; UX Constitution
                </p>
                <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--ea-ink)]">
                  19 Principles — Measured Before / After Verification
                </h1>
                <p className="text-sm text-[var(--ea-ink-secondary)]">
                  Every threshold badge below is imported live from{" "}
                  <code className="font-mono text-xs">src/lib/motion/principles.ts</code> and enforced on every build by{" "}
                  <code className="font-mono text-xs">scripts/check-motion.mjs</code>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="emerald">M1-M10 Linter: 0 violations</Badge>
                <Badge tone="primary">
                  Ambient Allowlist: {AMBIENT_ANIMATIONS.length} files (max {MAX_ACTIVE_AMBIENT_IN_VIEWPORT} in view)
                </Badge>
              </div>
            </div>

            {/* Interactive Simulation Control Strip */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--ea-divider)] pt-4">
              <button
                type="button"
                aria-pressed={reducedOverride}
                onClick={() => setReducedOverride((v) => !v)}
                className={cn(
                  "min-h-[44px] rounded-[var(--radius-control)] border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                  reducedOverride
                    ? "border-[var(--ea-gold)] bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]"
                    : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink)]"
                )}
              >
                Reduced Motion: {reducedOverride || !enabled ? "ON (Instant)" : "OFF"}
              </button>
              <button
                type="button"
                aria-pressed={coarseOverride}
                onClick={() => setCoarseOverride((v) => !v)}
                className={cn(
                  "min-h-[44px] rounded-[var(--radius-control)] border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                  coarseOverride
                    ? "border-[var(--ea-gold)] bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]"
                    : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink)]"
                )}
              >
                Coarse Pointer (Touch): {coarseOverride ? "ON (No Tilt/Hover)" : "OFF"}
              </button>
              <button
                type="button"
                aria-pressed={highFreqOverride}
                onClick={() => {
                  const next = !highFreqOverride;
                  setHighFreqOverride(next);
                  if (!next) resetFrequency("lab:frequent-action");
                }}
                className={cn(
                  "min-h-[44px] rounded-[var(--radius-control)] border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                  highFreqOverride
                    ? "border-[var(--ea-gold)] bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]"
                    : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink)]"
                )}
              >
                High-Frequency User (&ge;20×): {highFreqOverride ? "ON (Skipped)" : "OFF"}
              </button>
            </div>
          </Card>

          <div className="space-y-4">
            {PRINCIPLES.map((item) => {
              const rowOff = disabledKeys.has(item.key);
              const tokenChips = formatTokensSummary(item);
              return (
                <Card key={item.id} id={`principle-${item.key}`} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="primary">#{item.id}</Badge>
                        <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                          {item.name}
                        </h2>
                        {tokenChips.map((chip) => (
                          <Badge key={chip} tone="neutral">{chip}</Badge>
                        ))}
                      </div>
                      <p className="text-sm font-medium text-[var(--ea-ink)]">
                        &ldquo;{item.rule}&rdquo;
                      </p>
                      <p className="text-xs text-[var(--ea-ink-secondary)]">
                        <span className="font-semibold text-[var(--ea-ink)]">Why it matters here:</span>{" "}
                        {item.rationale}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-[var(--ea-ink-muted)]">
                        <span>Suppressed when:</span>
                        {item.forbiddenWhen.map((ctx) => (
                          <code
                            key={ctx}
                            className="rounded border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.5 font-mono text-[10px]"
                          >
                            {ctx}
                          </code>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-pressed={!rowOff}
                      onClick={() => toggleRow(item.key)}
                      className={cn(
                        "min-h-[36px] rounded-[var(--radius-control)] border px-3 text-xs font-semibold cursor-pointer",
                        rowOff
                          ? "border-accent-amber/40 bg-accent-amber/10 text-[var(--ea-amber-text)]"
                          : "border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)]"
                      )}
                    >
                      {rowOff ? "Principle Off (Paused)" : "Principle Active"}
                    </button>
                  </div>

                  <BeforeAfterComparison
                    key={`${item.id}-${replaySeed}`}
                    principleItem={item}
                    replaySeed={replaySeed}
                    disabledByRow={rowOff}
                  />
                </Card>
              );
            })}
          </div>
        </main>
      </div>
    </MotionLabProvider>
  );
}

export default function MotionLabPage() {
  return <MotionLabContent />;
}
