"use client";

import { useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type TargetAndTransition,
  type Transition,
} from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";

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
  borderColor: "var(--ea-border-interactive)",
  transition: SPRINGS.snappy,
};

export const ROW_HOVER_TARGET: TargetAndTransition = {
  y: -2,
  transition: SPRINGS.snappy,
};

export const PRESSABLE_TARGET: TargetAndTransition = {
  scale: 0.98,
  transition: SPRINGS.snappy,
};

export const PRIMARY_BUTTON_HOVER: TargetAndTransition = {
  y: -1,
  filter: "brightness(1.08)",
  transition: { duration: MOTION.durations.hoverLift, ease: MOTION.easings.emphasized },
};

export const SOFT_BUTTON_HOVER: TargetAndTransition = {
  y: -1,
  filter: "brightness(1.03)",
  transition: { duration: MOTION.durations.hoverLift, ease: MOTION.easings.emphasized },
};

export const PRIMARY_BUTTON_TAP: TargetAndTransition = {
  scale: 0.97,
  y: 0,
  transition: SPRINGS.snappy,
};

export const ICON_GLYPH_HOVER: TargetAndTransition = {
  scale: 1.08,
  rotate: 9,
  transition: SPRINGS.snappy,
};

export const ICON_GLYPH_REST: TargetAndTransition = {
  scale: 1,
  rotate: 0,
  transition: SPRINGS.snappy,
};

export const ICON_BUTTON_HOVER: TargetAndTransition = {
  scale: 1.08,
  rotate: 9,
  transition: SPRINGS.snappy,
};

export const ICON_BUTTON_TAP: TargetAndTransition = {
  y: 1,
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
  x: 2,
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
        whileHover: SOFT_BUTTON_HOVER,
        whileTap: PRIMARY_BUTTON_TAP,
        transition: SPRINGS.snappy,
      };
    case "iconButton":
      return {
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

/**
 * Cursor-following surface tilt (<= maxDeg degrees) + specular glare overlay.
 * Spring stiffness ~200 (`SPRINGS.cursor`); automatically disabled on touch / coarse
 * pointers and whenever reduced motion / Off mode is active.
 */
export function useCursorTilt(options?: { maxDeg?: number; disabled?: boolean }) {
  const maxDeg = options?.maxDeg ?? 3;
  const { enabled } = useMotionSafe();
  const [hovered, setHovered] = useState(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setIsCoarsePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const active = enabled && !options?.disabled && !isCoarsePointer;

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, SPRINGS.cursor);
  const sy = useSpring(my, SPRINGS.cursor);
  const rotateX = useTransform(sy, [-0.5, 0.5], [maxDeg, -maxDeg]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-maxDeg, maxDeg]);
  const gx = useTransform(sx, [-0.5, 0.5], [15, 85]);
  const gy = useTransform(sy, [-0.5, 0.5], [15, 85]);
  const glareBackground = useMotionTemplate`radial-gradient(280px circle at ${gx}% ${gy}%, rgba(19, 109, 236, 0.11), transparent 72%)`;

  function handlePointerMove(e: ReactPointerEvent<HTMLElement>) {
    if (!active || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    mx.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
    my.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
    if (!hovered) setHovered(true);
  }

  function handlePointerLeave() {
    setHovered(false);
    mx.set(0);
    my.set(0);
  }

  return {
    active,
    hovered: active && hovered,
    tiltStyle: active
      ? {
          rotateX,
          rotateY,
          transformPerspective: 1100,
        }
      : undefined,
    glareBackground,
    handlers: active
      ? {
          onPointerMove: handlePointerMove,
          onPointerLeave: handlePointerLeave,
        }
      : {},
  };
}

/**
 * Compositor-safe animated focus-visible ring fade-in (140ms opacity + subtle scale settle).
 * Renders without box-shadow transition so focus feedback stays off the paint thread.
 */
export function AnimatedFocusRing({
  visible,
  roundedClass = "rounded-[inherit]",
}: {
  visible: boolean;
  roundedClass?: string;
}) {
  const { enabled } = useMotionSafe();
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.985,
      }}
      transition={
        enabled
          ? { duration: MOTION.durations.focusRing, ease: MOTION.easings.emphasized }
          : INSTANT_TRANSITION
      }
      className={`pointer-events-none absolute -inset-[2px] ${roundedClass} shadow-[var(--ea-focus-ring)]`}
    />
  );
}
