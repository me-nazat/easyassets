export const CHART_EASE = [0.22, 1, 0.36, 1] as const;

export const RECHARTS_CHART_EASE = "cubic-bezier(0.22,1,0.36,1)" as const;

export const CHART_OVERSHOOT_EASE = [0.34, 1.32, 0.64, 1] as const;

export const CHART_SPRING = {
  type: "spring",
  stiffness: 120,
  damping: 22,
} as const;

export const CHART_HOVER_SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 26,
} as const;

export const CHART_TOOLTIP_SPRING = {
  stiffness: 320,
  damping: 30,
  mass: 0.45,
} as const;

export const CHART_DURATIONS = {
  areaDrawMs: 820,
  areaDrawSec: 0.82,
  areaFillDelayMs: 120,
  areaFillDelaySec: 0.12,
  barGrowSec: 0.44,
  barStaggerSec: 0.032,
  heatmapTransitionMs: 300,
  illustrationStaggerSec: 0.04,
  illustrationBreatheSec: 6,
} as const;

export function resolveRechartsAnimation(
  enabled: boolean,
  durationMs: number = CHART_DURATIONS.areaDrawMs,
  beginMs = 0
) {
  return {
    isAnimationActive: enabled,
    animationDuration: enabled ? durationMs : 0,
    animationBegin: enabled ? beginMs : 0,
    animationEasing: RECHARTS_CHART_EASE,
  } as const;
}
