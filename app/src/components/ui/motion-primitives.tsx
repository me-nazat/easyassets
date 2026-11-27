"use client";

import { SPRINGS, useMotionSafe } from "@/lib/motion";
import type { TargetAndTransition, Transition } from "framer-motion";

export type TactileKind =
  | "interactiveCard"
  | "staticCard"
  | "primaryButton"
  | "button"
  | "iconButton"
  | "chip"
  | "legendDot";

export interface TactileMotionProps {
  whileHover?: TargetAndTransition;
  whileTap?: TargetAndTransition;
  transition?: Transition;
}

export const HOVER_LIFT_TARGET: TargetAndTransition = {
  y: -2,
  transition: SPRINGS.snappy,
};

export const PRESSABLE_TARGET: TargetAndTransition = {
  scale: 0.985,
  transition: SPRINGS.snappy,
};

export const PRIMARY_BUTTON_HOVER: TargetAndTransition = {
  y: -1,
  transition: SPRINGS.snappy,
};

export const PRIMARY_BUTTON_TAP: TargetAndTransition = {
  scale: 0.97,
  y: 0,
  transition: SPRINGS.snappy,
};

export const ICON_BUTTON_HOVER: TargetAndTransition = {
  scale: 1.06,
  transition: SPRINGS.snappy,
};

export const ICON_BUTTON_TAP: TargetAndTransition = {
  scale: 0.92,
  transition: SPRINGS.snappy,
};

export const CHIP_HOVER: TargetAndTransition = {
  scale: 1.03,
  transition: SPRINGS.snappy,
};

export const CHIP_TAP: TargetAndTransition = {
  scale: 0.96,
  transition: SPRINGS.snappy,
};

export const NAV_ICON_HOVER: TargetAndTransition = {
  scale: 1.08,
  rotate: -4,
  transition: SPRINGS.snappy,
};

export const LEGEND_DOT_HOVER: TargetAndTransition = {
  scale: 1.4,
  transition: SPRINGS.bouncy,
};

/**
 * Differentiated tactile physics hook — replaces blanket CSS hover lifts.
 * Returns empty props automatically when reduced motion or off mode is active.
 */
export function useTactileProps(
  kind: TactileKind,
  disabled = false
): TactileMotionProps {
  const { enabled } = useMotionSafe();
  if (!enabled || disabled || kind === "staticCard") {
    return {};
  }

  switch (kind) {
    case "interactiveCard":
      return {
        whileHover: HOVER_LIFT_TARGET,
        whileTap: PRESSABLE_TARGET,
        transition: SPRINGS.snappy,
      };
    case "primaryButton":
      return {
        whileHover: PRIMARY_BUTTON_HOVER,
        whileTap: PRIMARY_BUTTON_TAP,
        transition: SPRINGS.snappy,
      };
    case "button":
      return {
        whileTap: PRIMARY_BUTTON_TAP,
        transition: SPRINGS.snappy,
      };
    case "iconButton":
      return {
        whileHover: ICON_BUTTON_HOVER,
        whileTap: ICON_BUTTON_TAP,
        transition: SPRINGS.snappy,
      };
    case "chip":
      return {
        whileHover: CHIP_HOVER,
        whileTap: CHIP_TAP,
        transition: SPRINGS.snappy,
      };
    case "legendDot":
      return {
        whileHover: LEGEND_DOT_HOVER,
        transition: SPRINGS.bouncy,
      };
    default:
      return {};
  }
}
