import type { Transition, Variants } from "framer-motion";

export const EA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const EA_TRANSITION: Transition = {
  duration: 0.45,
  ease: EA_EASE,
};

export const EA_VIEWPORT = {
  once: true,
  margin: "-100px",
} as const;

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: EA_EASE },
  },
};

export const staggerParentVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: EA_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.14, ease: EA_EASE },
  },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: EA_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.15, ease: EA_EASE },
  },
};

export const bottomSheetVariants: Variants = {
  hidden: { opacity: 0, y: "100%" },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EA_EASE },
  },
  exit: {
    opacity: 0,
    y: "100%",
    transition: { duration: 0.2, ease: EA_EASE },
  },
};
