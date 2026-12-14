import { useContext, useSyncExternalStore } from "react";
import confetti from "canvas-confetti";
import {
  MotionConfigContext,
  useReducedMotionConfig,
  type Transition,
  type Variants,
} from "framer-motion";
import { MOTION_DURATION_TIERS } from "./motion/principles";
import { shouldSkipEntranceForFrequency } from "./visit-frequency";

export type MotionPreference = "full" | "reduced" | "off";

/**
 * EasyAssets Spring Physics Presets
 * Tween easing is reserved for opacity; physics drives position, scale, and rotation.
 */
export const SPRINGS = {
  // snappy — buttons, chips, toggles, small controls (<110ms response)
  snappy: { type: "spring", stiffness: 580, damping: 32, mass: 0.65 },
  // liquid — silky fluid transitions for tabs, pills, sheen cards & hover elevations
  liquid: { type: "spring", stiffness: 360, damping: 28, mass: 0.78 },
  // smooth — cards, panels, page-level movement
  smooth: { type: "spring", stiffness: 300, damping: 28, mass: 0.85 },
  // gentle — large surfaces, drawers, sheets
  gentle: { type: "spring", stiffness: 210, damping: 26, mass: 1.0 },
  // bouncy — celebratory moments (achievements, badges, confetti, ~8% overshoot)
  bouncy: { type: "spring", stiffness: 400, damping: 14, mass: 0.78 },
  // cursor — pointer-tracking surface tilt & specular reflection (~200 stiffness)
  cursor: { type: "spring", stiffness: 200, damping: 24, mass: 0.85 },
  // specialized scroll & numeric counter physics
  parallax: { stiffness: 190, damping: 28, mass: 0.88 },
  counter: { type: "spring", stiffness: 180, damping: 26, mass: 0.95 },
  // chart choreography physics
  chart: { type: "spring", stiffness: 135, damping: 22 },
  chartHover: { type: "spring", stiffness: 360, damping: 26 },
  chartTooltip: { stiffness: 340, damping: 30, mass: 0.42 },
} as const satisfies Record<string, Transition>;

/**
 * EasyAssets Motion System ("Liquidity" Vocabulary)
 * Single source of truth for durations, easings, springs, and reduced-safe variants.
 */
export const MOTION = {
  durations: {
    instant: 0,
    tooltip: 0.06,
    chartTooltip: 0.08,
    feedback: 0.12,
    pageIn: 0.42,
    pageOut: 0.22,
    focusRing: 0.14,
    hoverLift: 0.16,
    small: 0.18,
    backdrop: 0.2,
    standard: 0.24,
    collapse: 0.28,
    crossfade: 0.3,
    skeletonCrossfade: 0.3,
    fxDigit: 0.3,
    large: 0.36,
    sectionReveal: 0.42,
    chartMorph: 0.32,
    chartLabelFade: 0.22,
    fillFade: 0.4,
    barGrow: 0.44,
    donutDraw: 0.56,
    hero: 0.52,
    diagramSlow: 0.65,
    processDraw: 0.72,
    sheen: 0.6,
    sankeyDraw: 0.6,
    tintFade: 0.6,
    draw: 0.9,
    chart: 0.45,
    ambientFlow: 1.6,
    progressOver: 1.5,
    sparkPulse: 2,
    progressIdle: 2.1,
    ambientPulse: 2.2,
    orbitPulse: 2.6,
    ambientMedium: 3.4,
    logoFloat: 4.2,
    illustrationBreathe: 6,
    ambientSlow: 7,
    sankeyFlow: 7.5,
    anchorScroll: 1.2,
    exitFeedback: 0.08,
    exitSmall: 0.1,
    exitStandard: 0.14,
    exitLarge: 0.16,
  },
  durationsMs: {
    tooltip: 60,
    chartTooltip: 80,
    feedback: 120,
    hoverLift: 160,
    small: 180,
    backdrop: 200,
    standard: 240,
    crossfade: 300,
    fxDigit: 300,
    chartMorph: 320,
    large: 360,
    counterReroll: 400,
    pageIn: 420,
    pageOut: 220,
    themeReveal: 650,
    hero: 520,
    tintFade: 600,
    sankeyDraw: 600,
    draw: 900,
    chart: 450,
    toast: 240,
    submitMorph: 460,
  },
  easings: {
    emphasized: [0.2, 0, 0, 1] as [number, number, number, number],
    standard: [0.4, 0, 0.2, 1] as [number, number, number, number],
    organicInOut: [0.45, 0, 0.2, 1] as [number, number, number, number],
    smoothOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
    decelerate: [0.05, 0.7, 0.1, 1] as [number, number, number, number],
    overshoot: [0.34, 1.56, 0.64, 1] as [number, number, number, number],
    chart: [0.22, 1, 0.36, 1] as [number, number, number, number],
    chartOvershoot: [0.34, 1.32, 0.64, 1] as [number, number, number, number],
  },
  /** Mass- and distance-calibrated timing tiers (asymmetric faster exits). */
  tiers: MOTION_DURATION_TIERS,
  timing: {
    micro: { enter: 0.14, exit: 0.10 },
    control: { enter: 0.24, exit: 0.14 },
    panel: { enter: 0.30, exit: 0.18 },
    sheet: { enter: 0.38, exit: 0.22 },
    reveal: { enter: 0.65, exit: 0.24 },
    heroChart: { enter: 0.90, exit: 0.28 },
    celebration: { enter: 0.45, exit: 0.20 },
  },
  springs: SPRINGS,
  stagger: {
    cards: 0.07,
    routeSections: 0.07,
    fast: 0.025,
    delayChildren: 0.04,
    chartsDelay: 0.12,
    maxRowStagger: 12,
    maxCellStagger: 8,
    microBarStep: 0.008,
    donutSlice: 0.04,
    divergingBar: 0.04,
    illustration: 0.04,
    waterfallStep: 0.05,
    barStep: 0.032,
  },
  viewport: {
    standard: { once: true, margin: "-80px" } as const,
    hero: { once: true, amount: 0.25 } as const,
  },
  drag: {
    dismissVelocity: 500,
    dismissOffset: 100,
    sheetConstraints: { top: 0 } as const,
    sheetElastic: { top: 0.08, bottom: 0.52 } as const,
    sheetBounce: { bounceStiffness: 360, bounceDamping: 28 } as const,
  },
  countUp: {
    durationMs: 480,
    rerollMs: 400,
    spring: { stiffness: 160, damping: 26, mass: 1 } as const,
  },
} as const;

/* Compatibility aliases preserved cleanly */
export const EA_EASE = MOTION.easings.emphasized;
export const INSTANT_TRANSITION: Transition = { duration: 0 };
export const EA_TRANSITION: Transition = {
  duration: MOTION.durations.standard,
  ease: MOTION.easings.emphasized,
};
export const EA_VIEWPORT = MOTION.viewport.standard;

/**
 * Returns the variants ONLY when motion is definitely allowed (`useReducedMotionConfig() === false`
 * and `skipAnimations` is not active).
 * While `reduced` is `null` (SSR / unresolved) or `true`, returns `undefined` so elements never
 * get pinned at `opacity: 0`.
 */
export function useMotionVariants<T extends Variants>(variants: T): T | undefined {
  const hydrated = useHydrated();
  const configReduced = useReducedMotionConfig();
  const { skipAnimations } = useContext(MotionConfigContext);
  return hydrated && configReduced === false && !skipAnimations ? variants : undefined;
}

/**
 * Unified reduced-motion & preference-aware hook.
 * Guarantees content stays visible when reduced motion is active or unresolved (SSR).
 */
const emptySubscribe = () => () => { };

/**
 * Returns `false` on SSR and initial hydration pass, then `true` once hydrated.
 * Prevents SSR/client DOM mismatches when motion-gated elements render conditionally.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function subscribeDomMotion(onStoreChange: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => { };
  }
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.attributeName === "data-motion") {
        onStoreChange();
        break;
      }
    }
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  const mq =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  mq?.addEventListener("change", onStoreChange);
  return () => {
    observer.disconnect();
    mq?.removeEventListener("change", onStoreChange);
  };
}

function readDomMotionMode(): MotionPreference {
  if (typeof document === "undefined") return "reduced";
  const attr = document.documentElement.dataset.motion;
  if (attr === "full" || attr === "reduced" || attr === "off") return attr;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full";
  }
  return "full";
}

export function useMotionSafe(options?: { frequencyKey?: string; threshold?: number }) {
  const domMode = useSyncExternalStore<MotionPreference>(
    subscribeDomMotion,
    readDomMotionMode,
    () => "reduced"
  );
  const configReduced = useReducedMotionConfig();
  const { skipAnimations } = useContext(MotionConfigContext);

  const off = Boolean(skipAnimations) || domMode === "off";
  const enabled = !off && domMode === "full" && configReduced !== true;
  const reduced = !enabled;
  const mode: MotionPreference = off ? "off" : enabled ? "full" : "reduced";
  const skipEntrance =
    !enabled ||
    (options?.frequencyKey
      ? shouldSkipEntranceForFrequency(options.frequencyKey, options?.threshold ?? 40)
      : false);

  return {
    enabled,
    reduced,
    off,
    mode,
    skipEntrance,
    shouldAnimateEntrance: enabled && !skipEntrance,
    variants: <T extends Variants>(variant: T): T | undefined =>
      enabled && !skipEntrance ? variant : undefined,
    transition: enabled ? SPRINGS.smooth : INSTANT_TRANSITION,
    spring: (preset: "snappy" | "smooth" | "gentle" | "bouncy" = "smooth"): Transition =>
      enabled ? SPRINGS[preset] : INSTANT_TRANSITION,
  };
}

/**
 * Pure helper for explicit reduced-state overrides.
 * Strictly requires `reduced === false` to return variants so `null` (SSR) never pins `opacity: 0`.
 */
export function resolveMotionVariant<T extends Variants>(
  variant: T,
  reduced: boolean | null | undefined,
  mode: "opacity" | "none" = "none"
): T | Variants | undefined {
  if (reduced === false) return variant;
  if (mode === "none") return undefined;
  // Return visible static targets so even if a component renders initial="hidden",
  // unresolved or reduced motion never leaves elements invisible.
  return undefined;
}

/* ── Complete GPU-Cheap Variant Library (transform & opacity only) ── */

/** Subtle opacity cross-fade for lightweight overlays and inline text swaps. */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: MOTION.durations.small,
      ease: MOTION.easings.standard,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Upward spring entrance for cards, sections, and content blocks. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: MOTION.durations.exitStandard,
      ease: MOTION.easings.standard,
    },
  },
};

/** Masked line reveal for editorial headings and hero statements. */
export const maskReveal: Variants = {
  hidden: { opacity: 0, y: 22, clipPath: "inset(0 0 100% 0)" },
  visible: {
    opacity: 1,
    y: 0,
    clipPath: "inset(0 0 -12% 0)",
    transition: {
      ...SPRINGS.smooth,
      opacity: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    clipPath: "inset(0 0 100% 0)",
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Downward spring entrance for top bars, headers, and dropped banners. */
export const fadeDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Crisp spring scale entrance (0.96 -> 1) for cards, popovers, and chips. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: SPRINGS.snappy,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Side-panel spring slide entrance from left. */
export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    x: -16,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Side-panel spring slide entrance from right. */
export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    x: 16,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Accordion and collapsible row reveal using GPU-cheap scaleY + opacity. */
export const expandFrom: Variants = {
  hidden: { opacity: 0, scaleY: 0.92 },
  visible: {
    opacity: 1,
    scaleY: 1,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    scaleY: 0.92,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Slow, soft entry for large surfaces, hero mockups, and architectural illustrations. */
export const driftIn: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRINGS.gentle,
  },
};

/** Parent orchestrator for staggered lists and card grids. */
export const listContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.035,
      delayChildren: MOTION.stagger.delayChildren,
    },
  },
};

/** Child row/card item rising smoothly inside a `listContainer`. */
export const listItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: MOTION.durations.exitStandard,
      ease: MOTION.easings.standard,
    },
  },
};

/** Tactile recipes for direct interaction spreads on motion elements. */
export const pressable = {
  whileTap: { scale: 0.96 },
  transition: SPRINGS.snappy,
} as const;

export const hoverLift = {
  whileHover: { y: -3, scale: 1.005 },
  whileTap: { scale: 0.985 },
  transition: SPRINGS.snappy,
} as const;

export const numberRoll = {
  transition: SPRINGS.counter,
} as const;

/* Choreography stage containers */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: MOTION.stagger.cards,
      delayChildren: MOTION.stagger.delayChildren,
    },
  },
};

export const stagger = staggerContainer;

export const staggerFast: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: MOTION.stagger.fast,
      delayChildren: MOTION.stagger.delayChildren,
    },
  },
};

export const chartStageContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: MOTION.stagger.chartsDelay,
      staggerChildren: MOTION.stagger.cards,
    },
  },
};

export const drawIn: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: {
        duration: MOTION.durations.draw,
        ease: MOTION.easings.emphasized,
      },
      opacity: {
        duration: MOTION.durations.feedback,
        ease: MOTION.easings.standard,
      },
    },
  },
};

/** Exaggeration: whole-card / lock shake with subtle angular decay on auth or validation failures. */
export const errorShakeVariants: Variants = {
  idle: { x: 0, rotate: 0 },
  shake: {
    x: [0, -10, 10, -7, 7, -3, 3, 0],
    rotate: [0, -0.65, 0.65, -0.35, 0.35, 0, 0, 0],
    transition: {
      duration: 0.36,
      ease: MOTION.easings.organicInOut,
    },
  },
};

/** Anticipation + Arc exit: brief opposite wind-up beat before curving cleanly out. */
export const anticipationExitVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: [1, 1, 0],
    x: [0, -6, 22],
    y: [0, 2, -6],
    scale: [1, 1.015, 0.95],
    transition: {
      duration: 0.24,
      times: [0, 0.28, 1],
      ease: MOTION.easings.organicInOut,
    },
  },
};

/** Arc motion helper: separates X and Y timing curves so diagonal travel forms a natural curve. */
export function buildArcTransition(duration: number = MOTION.durations.standard, delay = 0): Transition {
  return {
    x: { duration, delay, ease: [0.42, 0, 0.58, 1] },
    y: { duration, delay, ease: [0.16, 1, 0.3, 1] },
    scale: { ...SPRINGS.snappy, delay },
    opacity: { duration: Math.min(duration, MOTION.durations.small), delay, ease: MOTION.easings.smoothOut },
  };
}

/** Follow-through container & child variants so inner badges/controls settle a beat after the parent stops. */
export const followThroughContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.045,
    },
  },
};

export const followThroughItem: Variants = {
  hidden: { opacity: 0, y: 5 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRINGS.snappy,
  },
};

/**
 * Pure rubber-band resistance curve: smoothly compresses over-pull past bounds
 * with asymptotic damping, feeling soft and elastic rather than hitting a hard wall.
 */
export function rubberBandOffset(delta: number, maxStretch = 56, factor = 0.42): number {
  if (delta === 0 || maxStretch <= 0) return 0;
  const sign = delta < 0 ? -1 : 1;
  const abs = Math.abs(delta);
  const damped = (abs * factor * maxStretch) / (abs * factor + maxStretch);
  return sign * Math.min(maxStretch, damped);
}

/* Compatibility aliases preserved cleanly */
export const riseIn = fadeUp;
export const blurIn = driftIn;
export const fadeUpVariants = fadeUp;
export const staggerParentVariants = listContainer;

/** Composed route shell entrance (420ms settle in, 220ms fade + 8px lift out, GPU transform+opacity). */
export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION.durations.pageIn,
      ease: MOTION.easings.smoothOut,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: MOTION.durations.pageOut,
      ease: MOTION.easings.standard,
    },
  },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRINGS.gentle,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 6,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

/** Directional 240ms GPU blur-slide panel swap for Tabs, SegmentedControls, and Hub views. */
export const tabBlurSlideVariants: Variants = {
  enter: (dir: number = 1) => ({
    opacity: 0,
    x: dir * 8,
    filter: "blur(4px)",
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      duration: MOTION.durations.standard,
      ease: MOTION.easings.emphasized,
    },
  },
  exit: (dir: number = 1) => ({
    opacity: 0,
    x: dir * -8,
    filter: "blur(4px)",
    transition: {
      duration: MOTION.durations.exitStandard,
      ease: MOTION.easings.standard,
    },
  }),
};

/** Anchored popover entrance (scale 0.95 -> 1 from origin corner, 180ms). */
export const popoverOriginVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: MOTION.durations.small,
      ease: MOTION.easings.emphasized,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: MOTION.durations.exitFeedback,
      ease: MOTION.easings.standard,
    },
  },
};

/** 300ms GPU crossfade for empty <-> data <-> skeleton surface settle. */
export const surfaceCrossfadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: MOTION.durations.skeletonCrossfade,
      ease: MOTION.easings.smoothOut,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: MOTION.durations.skeletonCrossfade,
      ease: MOTION.easings.standard,
    },
  },
};

export const bottomSheetVariants: Variants = {
  hidden: { opacity: 0, y: "100%" },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRINGS.gentle,
  },
  exit: {
    opacity: 0,
    y: "100%",
    transition: {
      duration: MOTION.durations.exitLarge,
      ease: MOTION.easings.standard,
    },
  },
};

/**
 * Tuned celebratory ~1.5s burst anchored to the triggering control when a goal or debt hits 100% payoff.
 * Disabled silently under prefers-reduced-motion or user motion preference Reduced / Off.
 */
export function fireMilestoneConfetti(originEl?: HTMLElement | null): void {
  if (typeof window === "undefined") return;
  const attrMotion = document.documentElement.dataset.motion;
  if (attrMotion === "reduced" || attrMotion === "off") return;
  if (attrMotion !== "full" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  let origin = { x: 0.5, y: 0.65 };
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && window.innerWidth > 0 && window.innerHeight > 0) {
      origin = {
        x: Math.min(0.95, Math.max(0.05, (rect.left + rect.width / 2) / window.innerWidth)),
        y: Math.min(0.92, Math.max(0.08, (rect.top + rect.height / 2) / window.innerHeight)),
      };
    }
  }

  void confetti({
    particleCount: 54,
    spread: 56,
    startVelocity: 32,
    ticks: 90,
    scalar: 0.88,
    disableForReducedMotion: true,
    colors: ["#E8D3A0", "#D4AF61", "#B38A3A", "#2E6B4F", "#F6E7C6"],
    origin,
  });
}
