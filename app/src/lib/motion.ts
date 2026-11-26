import confetti from "canvas-confetti";
import type { Transition, Variants } from "framer-motion";

/**
 * EasyAssets Motion System ("Liquidity" Vocabulary)
 * Single source of truth for durations, easings, springs, and reduced-safe variants.
 */
export const MOTION = {
  durations: {
    feedback: 0.12,
    small: 0.2,
    standard: 0.28,
    large: 0.4,
    hero: 0.56,
    draw: 0.9,
    sheen: 0.6,
    chart: 0.48,
    sparkPulse: 2,
    exitFeedback: 0.08,
    exitSmall: 0.12,
    exitStandard: 0.14,
    exitLarge: 0.24,
  },
  durationsMs: {
    feedback: 120,
    small: 200,
    standard: 280,
    large: 400,
    hero: 560,
    draw: 900,
    chart: 480,
    toast: 240,
    submitMorph: 300,
  },
  easings: {
    emphasized: [0.2, 0, 0, 1] as [number, number, number, number],
    standard: [0.4, 0, 0.2, 1] as [number, number, number, number],
    decelerate: [0.05, 0.7, 0.1, 1] as [number, number, number, number],
    overshoot: [0.34, 1.56, 0.64, 1] as [number, number, number, number],
  },
  springs: {
    snappy: { type: "spring", stiffness: 420, damping: 34, mass: 0.9 } as const,
    gentle: { type: "spring", stiffness: 200, damping: 26, mass: 1 } as const,
    bouncy: { type: "spring", stiffness: 320, damping: 20, mass: 0.8 } as const,
    parallax: { stiffness: 180, damping: 28, mass: 0.9 } as const,
    counter: { stiffness: 160, damping: 26, mass: 1 } as const,
  },
  stagger: {
    cards: 0.04,
    fast: 0.025,
    delayChildren: 0.02,
    chartsDelay: 0.12,
    maxRowStagger: 12,
  },
  viewport: {
    standard: { once: true, margin: "-80px" } as const,
    hero: { once: true, amount: 0.3 } as const,
  },
  drag: {
    dismissVelocity: 500,
    dismissOffset: 110,
    sheetConstraints: { top: 0, bottom: 420 } as const,
    sheetElastic: { top: 0.04, bottom: 0.45 } as const,
  },
  countUp: {
    durationMs: 560,
    spring: { stiffness: 160, damping: 26, mass: 1 } as const,
  },
} as const;

/* Compatibility aliases preserved cleanly */
export const EA_EASE = MOTION.easings.emphasized;
export const INSTANT_TRANSITION = { duration: 0.01 } as const;
export const EA_TRANSITION: Transition = {
  duration: MOTION.durations.standard,
  ease: MOTION.easings.emphasized,
};
export const EA_VIEWPORT = MOTION.viewport.standard;

/**
 * Helper: resolves to opacity-only or instant fallback when `reduced` motion is active.
 */
export function resolveMotionVariant(
  variant: Variants,
  reduced: boolean | null | undefined,
  mode: "opacity" | "none" = "opacity"
): Variants | undefined {
  if (!reduced) return variant;
  if (mode === "none") return undefined;
  return {
    hidden: { opacity: 0 },
    initial: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.01 } },
    animate: { opacity: 1, transition: { duration: 0.01 } },
    exit: { opacity: 0, transition: { duration: 0.01 } },
  };
}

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

export const riseIn: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: MOTION.durations.standard,
      ease: MOTION.easings.emphasized,
    },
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

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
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
    scale: 0.96,
    transition: {
      duration: MOTION.durations.exitSmall,
      ease: MOTION.easings.standard,
    },
  },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: MOTION.durations.small,
      ease: MOTION.easings.emphasized,
    },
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

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: MOTION.durations.small,
      ease: MOTION.easings.emphasized,
    },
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

export const blurIn: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: MOTION.durations.large,
      ease: MOTION.easings.emphasized,
    },
  },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.24,
      ease: MOTION.easings.emphasized,
    },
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

/* Legacy alias names mapped to new system vocabulary */
export const fadeUpVariants = riseIn;
export const staggerParentVariants = staggerContainer;

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 10, filter: "blur(4px)" },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: MOTION.durations.standard,
      ease: MOTION.easings.emphasized,
    },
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

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: MOTION.springs.gentle,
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
    transition: MOTION.springs.gentle,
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
 * Disabled silently under prefers-reduced-motion.
 */
export function fireMilestoneConfetti(originEl?: HTMLElement | null): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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
