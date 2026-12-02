"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type TargetAndTransition,
  type Transition,
} from "framer-motion";
import {
  followThroughContainer,
  followThroughItem,
  INSTANT_TRANSITION,
  MOTION,
  rubberBandOffset,
  SPRINGS,
  useMotionSafe,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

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

/* Squash & Stretch tactile press targets: soft elastic yield rather than stiff linear scale */
export const PRESSABLE_TARGET: TargetAndTransition = {
  scaleX: 1.012,
  scaleY: 0.975,
  transition: SPRINGS.snappy,
};

export const PRIMARY_BUTTON_HOVER: TargetAndTransition = {
  y: -1.5,
  filter: "brightness(1.08)",
  transition: { duration: MOTION.durations.hoverLift, ease: MOTION.easings.smoothOut },
};

export const SOFT_BUTTON_HOVER: TargetAndTransition = {
  y: -1,
  filter: "brightness(1.03)",
  transition: { duration: MOTION.durations.hoverLift, ease: MOTION.easings.smoothOut },
};

export const PRIMARY_BUTTON_TAP: TargetAndTransition = {
  scaleX: 1.028,
  scaleY: 0.955,
  y: 0.5,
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
  scaleX: 1.06,
  scaleY: 0.92,
  y: 1,
  transition: SPRINGS.snappy,
};

export const CHIP_HOVER: TargetAndTransition = {
  scale: 1.03,
  transition: SPRINGS.snappy,
};

export const CHIP_TAP: TargetAndTransition = {
  scaleX: 1.045,
  scaleY: 0.945,
  transition: SPRINGS.snappy,
};

export const NAV_ICON_HOVER: TargetAndTransition = {
  x: 2.5,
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
 * Cursor-following surface tilt (<= maxDeg degrees) + specular glare overlay ("Solid drawing").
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
 * Rubber-banding overscroll container ("Rubber banding"):
 * When scrolled past the top/bottom (or left/right) boundary via wheel or touch,
 * content smoothly yields with asymptotic elastic resistance, then springs back.
 */
export function RubberBandScroll({
  axis = "y",
  maxStretch = 28,
  className,
  children,
}: {
  axis?: "x" | "y";
  maxStretch?: number;
  className?: string;
  children: ReactNode;
}) {
  const { enabled } = useMotionSafe();
  const scrollRef = useRef<HTMLDivElement>(null);
  const rawOffset = useMotionValue(0);
  const springOffset = useSpring(rawOffset, SPRINGS.smooth);
  const releaseTimer = useRef<number | null>(null);
  const touchStartPos = useRef<number | null>(null);

  const scheduleSnapBack = useCallback(() => {
    if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => {
      rawOffset.set(0);
    }, 110);
  }, [rawOffset]);

  useEffect(() => {
    return () => {
      if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    };
  }, []);

  function handleWheel(e: ReactWheelEvent<HTMLDivElement>) {
    if (!enabled) return;
    const el = scrollRef.current;
    if (!el) return;

    if (axis === "y") {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      const dy = e.deltaY;
      if ((atTop && dy < 0) || (atBottom && dy > 0)) {
        const next = rubberBandOffset(rawOffset.get() - dy * 0.45, maxStretch);
        rawOffset.set(next);
        scheduleSnapBack();
      }
    } else {
      const atLeft = el.scrollLeft <= 0;
      const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
      if (dx !== 0 && ((atLeft && dx < 0) || (atRight && dx > 0))) {
        const next = rubberBandOffset(rawOffset.get() - dx * 0.45, maxStretch);
        rawOffset.set(next);
        scheduleSnapBack();
      }
    }
  }

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    if (!enabled || e.touches.length === 0) return;
    touchStartPos.current = axis === "y" ? e.touches[0].clientY : e.touches[0].clientX;
  }

  function handleTouchMove(e: ReactTouchEvent<HTMLDivElement>) {
    if (!enabled || touchStartPos.current === null || e.touches.length === 0) return;
    const el = scrollRef.current;
    if (!el) return;
    const current = axis === "y" ? e.touches[0].clientY : e.touches[0].clientX;
    const delta = current - touchStartPos.current;

    if (axis === "y") {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((atTop && delta > 0) || (atBottom && delta < 0)) {
        rawOffset.set(rubberBandOffset(delta, maxStretch, 0.35));
      }
    } else {
      const atLeft = el.scrollLeft <= 0;
      const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((atLeft && delta > 0) || (atRight && delta < 0)) {
        rawOffset.set(rubberBandOffset(delta, maxStretch, 0.35));
      }
    }
  }

  function handleTouchEnd() {
    touchStartPos.current = null;
    rawOffset.set(0);
  }

  return (
    <div
      ref={scrollRef}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={cn(
        axis === "y" ? "overflow-y-auto overscroll-y-contain" : "overflow-x-auto overscroll-x-contain",
        className
      )}
    >
      <motion.div
        style={
          enabled
            ? axis === "y"
              ? { y: springOffset }
              : { x: springOffset }
            : undefined
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Secondary Action MicroBurst:
 * Radial 6-ray spark & expanding halo behind confirmation/toggle/copy actions
 * ("A small extra motion backs up the main one").
 */
const BURST_ANGLES = [0, 60, 120, 180, 240, 300] as const;

export function MicroBurst({
  triggerKey,
  tone = "emerald",
  radius = 18,
  className,
}: {
  triggerKey: number | string | boolean;
  tone?: "emerald" | "primary" | "amber";
  radius?: number;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  if (!enabled || !triggerKey) return null;

  const strokeColor =
    tone === "primary"
      ? "var(--color-primary)"
      : tone === "amber"
        ? "var(--color-accent-amber)"
        : "var(--color-accent-emerald)";

  return (
    <AnimatePresence>
      <motion.span
        key={String(triggerKey)}
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28, ease: MOTION.easings.smoothOut }}
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible",
          className
        )}
      >
        <motion.span
          initial={{ scale: 0.55, opacity: 0.75 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.24, ease: MOTION.easings.smoothOut }}
          style={{ borderColor: strokeColor }}
          className="absolute h-6 w-6 rounded-full border"
        />
        {BURST_ANGLES.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const tx = Math.round(Math.cos(rad) * radius);
          const ty = Math.round(Math.sin(rad) * radius);
          return (
            <motion.span
              key={deg}
              initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
              animate={{ x: tx, y: ty, scale: 0.2, opacity: 0 }}
              transition={{ duration: 0.26, ease: MOTION.easings.smoothOut }}
              style={{ backgroundColor: strokeColor }}
              className="absolute h-1 w-1 rounded-full"
            />
          );
        })}
      </motion.span>
    </AnimatePresence>
  );
}

/**
 * Arc Flight Token ("Arcs"):
 * Dispatches a lightweight curved quadratic-arc badge from `sourceEl` up to `targetEl`
 * (or slight upward-right arc if no target is given) for rewarding savings & action feedback.
 */
export function launchCurvedArcToken({
  sourceEl,
  targetEl,
  label,
  tone = "emerald",
}: {
  sourceEl?: HTMLElement | null;
  targetEl?: HTMLElement | null;
  label: string;
  tone?: "emerald" | "primary";
}): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const attrMotion = document.documentElement.dataset.motion;
  if (attrMotion === "reduced" || attrMotion === "off") return;
  if (attrMotion !== "full" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  if (!sourceEl) return;

  const sRect = sourceEl.getBoundingClientRect();
  if (sRect.width === 0 && sRect.height === 0) return;

  const startX = sRect.left + sRect.width / 2;
  const startY = sRect.top + sRect.height / 2;

  let endX = startX - 36;
  let endY = startY - 96;
  if (targetEl) {
    const tRect = targetEl.getBoundingClientRect();
    if (tRect.width > 0 && tRect.height > 0) {
      endX = tRect.left + tRect.width / 2;
      endY = tRect.top + tRect.height / 2;
    }
  }

  const midX = (startX + endX) / 2 + (endX >= startX ? -28 : 28);
  const midY = Math.min(startY, endY) - 44;

  const node = document.createElement("span");
  node.textContent = label;
  node.setAttribute("aria-hidden", "true");
  node.style.position = "fixed";
  node.style.left = "0px";
  node.style.top = "0px";
  node.style.zIndex = "9999";
  node.style.pointerEvents = "none";
  node.style.padding = "3px 9px";
  node.style.borderRadius = "9999px";
  node.style.fontSize = "11px";
  node.style.fontWeight = "700";
  node.style.fontVariantNumeric = "tabular-nums";
  node.style.color = "#ffffff";
  node.style.background =
    tone === "primary" ? "var(--color-primary)" : "var(--color-accent-emerald)";
  node.style.boxShadow = "0 6px 18px rgba(10,14,27,0.22)";
  document.body.appendChild(node);

  const anim = node.animate(
    [
      {
        transform: `translate3d(${startX}px, ${startY}px, 0) translate(-50%, -50%) scale(0.75)`,
        opacity: 0,
      },
      {
        transform: `translate3d(${midX}px, ${midY}px, 0) translate(-50%, -50%) scale(1.08)`,
        opacity: 1,
        offset: 0.45,
      },
      {
        transform: `translate3d(${endX}px, ${endY}px, 0) translate(-50%, -50%) scale(0.65)`,
        opacity: 0,
      },
    ],
    {
      duration: 280,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    }
  );
  anim.onfinish = () => node.remove();
  anim.oncancel = () => node.remove();
}

/**
 * Follow-through container and item ("The details keep moving a beat after the main thing stops").
 */
export function FollowThroughGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  return (
    <motion.div
      variants={enabled ? followThroughContainer : undefined}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function FollowThroughItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  return (
    <motion.div
      variants={enabled ? followThroughItem : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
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
