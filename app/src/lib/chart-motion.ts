import { MOTION, SPRINGS } from "./motion";

export const CHART_EASE = MOTION.easings.chart;

export const RECHARTS_CHART_EASE = "cubic-bezier(0.22,1,0.36,1)" as const;

export const CHART_OVERSHOOT_EASE = MOTION.easings.chartOvershoot;

export const CHART_SPRING = SPRINGS.chart;

export const CHART_HOVER_SPRING = SPRINGS.chartHover;

export const CHART_TOOLTIP_SPRING = SPRINGS.chartTooltip;

export const CHART_DURATIONS = {
  areaDrawMs: MOTION.durationsMs.draw,
  areaDrawSec: MOTION.durations.draw,
  areaFillDelayMs: MOTION.durationsMs.draw,
  areaFillDelaySec: MOTION.durations.draw,
  areaFillFadeSec: MOTION.durations.fillFade,
  rangeMorphMs: 280,
  barGrowSec: MOTION.durations.barGrow,
  barStaggerSec: MOTION.stagger.barStep,
  donutDrawSec: MOTION.durations.donutDraw,
  donutStaggerSec: MOTION.stagger.donutSlice,
  waterfallStaggerSec: MOTION.stagger.waterfallStep,
  sankeyDrawSec: MOTION.durations.sankeyDraw,
  sankeyFlowSec: MOTION.durations.sankeyFlow,
  heatmapTransitionMs: MOTION.durationsMs.fxDigit,
  tooltipMs: MOTION.durationsMs.chartTooltip,
  illustrationStaggerSec: MOTION.stagger.illustration,
  illustrationBreatheSec: MOTION.durations.illustrationBreathe,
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
