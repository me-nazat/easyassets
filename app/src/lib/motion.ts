import { useContext, useSyncExternalStore } from "react";
import confetti from "canvas-confetti";
import {
  MotionConfigContext,
  useReducedMotion,
  useReducedMotionConfig,
  type Transition,
  type Variants,
} from "framer-motion";

export type MotionPreference = "full" | "reduced" | "off";

/**
 * EasyAssets Spring Physics Presets
 * Tween easing is reserved for opacity; physics drives position, scale, and rotation.
 */
export const SPRINGS = {
  // snappy — buttons, chips, toggles, small controls (<120ms response)
  snappy: { type: "spring", stiffness: 520, damping: 34, mass: 0.7 },
  // smooth — cards, panels, page-level movement
  smooth: { type: "spring", stiffness: 260, damping: 30, mass: 0.9 },
  // gentle — large surfaces, drawers, sheets
  gentle: { type: "spring", stiffness: 180, damping: 26, mass: 1.1 },
  // bouncy — celebratory moments (achievements, badges, confetti, ~8% overshoot)
  bouncy: { type: "spring", stiffness: 380, damping: 14, mass: 0.8 },
  // specialized scroll & numeric counter physics
  parallax: { stiffness: 180, damping: 28, mass: 0.9 },
  counter: { type: "spring", stiffness: 160, damping: 26, mass: 1 },
} as const satisfies Record<string, Transition>;

/**
 * EasyAssets Motion System ("Liquidity" Vocabulary)
 * Single source of truth for durations, easings, springs, and reduced-safe variants.
 */
export const MOTION = {
  durations: {
    instant: 0,
    feedback: 0.12,
    small: 0.18,
    standard: 0.24,
    large: 0.36,
    hero: 0.52,
    draw: 0.85,
    sheen: 0.6,
    chart: 0.45,
    sparkPulse: 2,
    exitFeedback: 0.08,
    exitSmall: 0.12,
    exitStandard: 0.14,
    exitLarge: 0.22,
  },
  durationsMs: {
    feedback: 120,
    small: 180,
    standard: 240,
    large: 360,
    hero: 520,
    draw: 850,
    chart: 450,
    toast: 240,
    submitMorph: 300,
  },
  easings: {
    emphasized: [0.2, 0, 0, 1] as [number, number, number, number],
    standard: [0.4, 0, 0.2, 1] as [number, number, number, number],
    decelerate: [0.05, 0.7, 0.1, 1] as [number, number, number, number],
    overshoot: [0.34, 1.56, 0.64, 1] as [number, number, number, number],
  },
  springs: SPRINGS,
  stagger: {
    cards: 0.055,
    fast: 0.02,
    delayChildren: 0.02,
    chartsDelay: 0.12,
    maxRowStagger: 16,
  },
  viewport: {
    standard: { once: true, margin: "-60px" } as const,
    hero: { once: true, amount: 0.25 } as const,
  },
  drag: {
    dismissVelocity: 480,
    dismissOffset: 100,
    sheetConstraints: { top: 0 } as const,
    sheetElastic: { top: 0.05, bottom: 0.52 } as const,
  },
  countUp: {
    durationMs: 560,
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
  const configReduced = useReducedMotionConfig();
  const { skipAnimations } = useContext(MotionConfigContext);
  return configReduced === false && !skipAnimations ? variants : undefined;
}

/**
 * Unified reduced-motion & preference-aware hook.
 * Guarantees content stays visible when reduced motion is active or unresolved (SSR).
 */
const emptySubscribe = () => () => {};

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

export function useMotionSafe() {
  const osReduced = useReducedMotion();
  const configReduced = useReducedMotionConfig();
  const { skipAnimations } = useContext(MotionConfigContext);

  const effectiveReduced = configReduced !== null ? configReduced : osReduced;
  const enabled = effectiveReduced === false && !skipAnimations;
  const reduced = !enabled;
  const mode: MotionPreference = skipAnimations ? "off" : reduced ? "reduced" : "full";

  return {
    enabled,
    reduced,
    off: Boolean(skipAnimations),
    mode,
    variants: <T extends Variants>(variant: T): T | undefined => (enabled ? variant : undefined),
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

export const errorShakeVariants: Variants = {
  idle: { x: 0 },
  shake: {
    x: [0, -6, 6, -4, 4, 0],
    transition: {
      duration: 0.24,
      ease: MOTION.easings.standard,
    },
  },
};

/* Compatibility aliases preserved cleanly */
export const riseIn = fadeUp;
export const blurIn = driftIn;
export const fadeUpVariants = fadeUp;
export const staggerParentVariants = listContainer;

/** Composed route shell entrance (6px vertical settle over <=140ms, pure GPU transform+opacity). */
export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.13,
      ease: MOTION.easings.emphasized,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: 0.11,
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
    transition: SPRINGS.smooth,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: {
      duration: MOTION.durations.exitSmall,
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
    colors: ["#136dec", "#10b981", "#FFB800", "#F5F7FB"],
    origin,
  });
}
