"use client";

import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { formatCurrency } from "@/lib/currency";
import { addDaysIso, formatDisplayDate, toIsoDate } from "@/lib/dateUtils";
import {
  buildHeatmapGrid,
  computeHeatmapMonthHeaders,
  computeHeatmapPopoverPosition,
  type HeatmapCell,
  type HeatmapDailyDatum,
  type HeatmapPopoverRect,
  type HeatmapSeriesKind,
} from "@/lib/heatmap";
import { useHydrated, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Money } from "@/components/ui/Money";
import { MotionTabPanel } from "@/components/ui/MotionList";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartEmptyState, ChartErrorState, ChartSkeleton } from "@/components/charts/kit";

export interface ActivityHeatmapProps {
  dailySeries: ReadonlyArray<HeatmapDailyDatum>;
  currency: string;
  mode: "year" | "month";
  monthKey?: string;
  defaultSeries?: HeatmapSeriesKind;
  series?: HeatmapSeriesKind;
  onSeriesChange?: (next: HeatmapSeriesKind) => void;
  showSeriesToggle?: boolean;
  showSummaryStats?: boolean;
  variant?: "default" | "neutral";
  surface?: "default" | "neutral";
  selectedDate?: string | null;
  rippleOriginDate?: string | null;
  onSelectDate?: (date: string) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  className?: string;
}

const EXPENSE_RAMP: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]",
  1: "bg-accent-rose/20 border border-accent-rose/25",
  2: "bg-accent-rose/40 border border-accent-rose/45",
  3: "bg-accent-rose/60 border border-accent-rose/65",
  4: "bg-accent-rose/80 border border-accent-rose/85",
  5: "bg-accent-rose border border-accent-rose",
};

const EARNING_RAMP: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]",
  1: "bg-accent-emerald/20 border border-accent-emerald/25",
  2: "bg-accent-emerald/40 border border-accent-emerald/45",
  3: "bg-accent-emerald/60 border border-accent-emerald/65",
  4: "bg-accent-emerald/80 border border-accent-emerald/85",
  5: "bg-accent-emerald border border-accent-emerald",
};

const ROW_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const HEATMAP_ARIA_DF = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const ARIA_DATE_CACHE = new Map<string, string>();

function formatHeatmapAriaDateCached(iso: string): string {
  const key = iso.slice(0, 10);
  let formatted = ARIA_DATE_CACHE.get(key);
  if (!formatted) {
    formatted = HEATMAP_ARIA_DF.format(new Date(`${key}T00:00:00Z`));
    ARIA_DATE_CACHE.set(key, formatted);
  }
  return formatted;
}

interface PopoverShowPayload {
  date: string;
  weekdayLabel: string;
  earning: number;
  expense: number;
  rect: HeatmapPopoverRect;
}

interface HeatmapPopoverHandle {
  show: (payload: PopoverShowPayload) => void;
  scheduleHide: (delayMs?: number) => void;
  hideImmediate: () => void;
}

interface PopoverVisualState {
  isOpen: boolean;
  canGlide: boolean;
  x: number;
  y: number;
  transformOrigin: string;
  date: string;
  weekdayLabel: string;
  earning: number;
  expense: number;
}

const INITIAL_POPOVER_STATE: PopoverVisualState = {
  isOpen: false,
  canGlide: false,
  x: 0,
  y: 0,
  transformOrigin: "50% 100%",
  date: "",
  weekdayLabel: "",
  earning: 0,
  expense: 0,
};

/**
 * Single persistent portal-mounted liquid-glass golden popover per heatmap.
 * Isolated from the 365-cell grid so rapid hovering updates only this card via
 * GPU-accelerated translate3d with zero grid re-renders, zero unmount flicker,
 * and zero pointer-event interference.
 */
const HeatmapPopover = memo(
  forwardRef<
    HeatmapPopoverHandle,
    { currency: string; todayIso: string; enabled: boolean }
  >(function HeatmapPopover({ currency, todayIso, enabled }, ref) {
    const hydrated = useHydrated();
    const [state, setState] = useState<PopoverVisualState>(INITIAL_POPOVER_STATE);
    const cardRef = useRef<HTMLDivElement>(null);
    const hideTimerRef = useRef<number | null>(null);
    const wasOpenRef = useRef(false);
    const sizeRef = useRef<{ width: number; height: number }>({
      width: 256,
      height: 134,
    });

    const clearHideTimer = useCallback(() => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }, []);

    const closeNow = useCallback(() => {
      hideTimerRef.current = null;
      wasOpenRef.current = false;
      setState((prev) =>
        prev.isOpen || prev.canGlide ? { ...prev, isOpen: false, canGlide: false } : prev
      );
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        show(payload) {
          clearHideTimer();
          if (typeof window === "undefined") return;

          const placement = computeHeatmapPopoverPosition({
            cellRect: payload.rect,
            popoverSize: sizeRef.current,
            viewport: {
              width: window.innerWidth,
              height: window.innerHeight,
            },
            margin: 12,
            gap: 10,
            topSafeInset: 72,
          });

          const alreadyOpen = wasOpenRef.current;
          wasOpenRef.current = true;

          setState((prev) => ({
            isOpen: true,
            canGlide: alreadyOpen ? prev.canGlide : false,
            x: placement.x,
            y: placement.y,
            transformOrigin: placement.transformOrigin,
            date: payload.date,
            weekdayLabel: payload.weekdayLabel,
            earning: payload.earning,
            expense: payload.expense,
          }));
        },
        scheduleHide(delayMs = 68) {
          clearHideTimer();
          if (typeof window === "undefined") return;
          hideTimerRef.current = window.setTimeout(closeNow, delayMs);
        },
        hideImmediate() {
          clearHideTimer();
          closeNow();
        },
      }),
      [clearHideTimer, closeNow]
    );

    // Enable smooth GPU transform gliding strictly after initial coordinate snap
    useEffect(() => {
      if (!state.isOpen || state.canGlide || !enabled || typeof window === "undefined") return;
      const raf = window.requestAnimationFrame(() => {
        setState((prev) => (prev.isOpen && !prev.canGlide ? { ...prev, canGlide: true } : prev));
      });
      return () => window.cancelAnimationFrame(raf);
    }, [state.isOpen, state.canGlide, enabled]);

    // Observe rendered popover size asynchronously so edge clamping stays exact without reflow
    useEffect(() => {
      if (!hydrated || typeof ResizeObserver === "undefined") return;
      const el = cardRef.current;
      if (!el) return;

      const observer = new ResizeObserver((entries) => {
        const box = entries[0]?.borderBoxSize?.[0];
        if (box) {
          sizeRef.current = {
            width: Math.max(220, Math.round(box.inlineSize)),
            height: Math.max(100, Math.round(box.blockSize)),
          };
        } else {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0 && rect.height > 0) {
            sizeRef.current = {
              width: Math.max(220, Math.round(rect.width + 32)),
              height: Math.max(100, Math.round(rect.height + 24)),
            };
          }
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }, [hydrated]);

    // Dismiss cleanly on scroll, viewport resize, or Escape so fixed coords never go stale
    useEffect(() => {
      if (!state.isOpen || typeof window === "undefined") return;
      const handleScrollOrResize = () => {
        clearHideTimer();
        closeNow();
      };
      const handleKeyDown = (e: globalThis.KeyboardEvent) => {
        if (e.key === "Escape") {
          clearHideTimer();
          closeNow();
        }
      };
      window.addEventListener("scroll", handleScrollOrResize, { capture: true, passive: true });
      window.addEventListener("resize", handleScrollOrResize, { passive: true });
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("scroll", handleScrollOrResize, true);
        window.removeEventListener("resize", handleScrollOrResize);
        window.removeEventListener("keydown", handleKeyDown);
      };
    }, [state.isOpen, clearHideTimer, closeNow]);

    useEffect(() => () => clearHideTimer(), [clearHideTimer]);

    if (!hydrated || typeof document === "undefined") {
      return null;
    }

    const netDay = state.earning - state.expense;
    const isToday = state.date !== "" && state.date === todayIso;
    const isDualStream = state.earning > 0 && state.expense > 0;
    const displayDate = state.date
      ? `${state.weekdayLabel}, ${formatDisplayDate(state.date)}`
      : "";

    const outerTransition =
      enabled && state.canGlide
        ? "transform 145ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";

    const innerTransition = enabled
      ? state.isOpen
        ? "opacity 135ms cubic-bezier(0.22, 1, 0.36, 1), transform 135ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms"
        : "opacity 120ms cubic-bezier(0.22, 1, 0.36, 1), transform 120ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms 120ms"
      : "none";

    return createPortal(
      <div
        aria-hidden={!state.isOpen}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          zIndex: 45,
          pointerEvents: "none",
          transform: `translate3d(${state.x}px, ${state.y}px, 0)`,
          transition: outerTransition,
        }}
      >
        <div
          ref={cardRef}
          role="tooltip"
          data-heatmap-popover="true"
          data-open={state.isOpen ? "true" : "false"}
          style={{
            transformOrigin: state.transformOrigin,
            opacity: state.isOpen ? 1 : 0,
            transform: state.isOpen ? "scale(1)" : "scale(0.97)",
            visibility: state.isOpen ? "visible" : "hidden",
            transition: innerTransition,
          }}
          className="ea-liquid-glass-popover pointer-events-none relative min-w-[244px] max-w-[292px] rounded-[var(--ea-radius-lg)] px-4 py-3 text-[12px] text-[var(--ea-ink)] select-none"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--ea-gold-bright)]/70 to-transparent"
          />

          <div className="mb-2.5 flex items-center justify-between gap-3 border-b border-[var(--ea-gold-border)]/45 pb-2">
            <span className="font-heading text-[13px] font-semibold tracking-[-0.01em] text-[var(--ea-ink)] whitespace-nowrap">
              {displayDate}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {isDualStream ? (
                <span
                  aria-label="Dual-stream activity"
                  className="inline-block h-1.5 w-1.5 rounded-full bg-primary"
                />
              ) : null}
              {isToday ? (
                <span className="rounded-[var(--radius-pill)] border border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[var(--ea-primary-text)]">
                  Today
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5 tabular-nums">
            <div className="flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ea-ink-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-emerald" aria-hidden="true" />
                Inflow
              </span>
              <span className="font-semibold text-[var(--ea-emerald-text)]">
                <Money value={state.earning} currency={currency} />
              </span>
            </div>

            <div className="flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ea-ink-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-rose" aria-hidden="true" />
                Outflow
              </span>
              <span className="font-semibold text-[var(--ea-rose-text)]">
                <Money value={state.expense} currency={currency} />
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-6 border-t border-[var(--ea-gold-border)]/40 pt-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ea-ink-secondary)]">
                Net
              </span>
              <span
                className={cn(
                  "text-[13px] font-bold tracking-[-0.01em]",
                  netDay > 0
                    ? "text-[var(--ea-emerald-text)]"
                    : netDay < 0
                      ? "text-[var(--ea-rose-text)]"
                      : "text-[var(--ea-ink)]"
                )}
              >
                {netDay > 0 ? "+" : netDay < 0 ? "−" : ""}
                <Money value={Math.abs(netDay)} currency={currency} />
              </span>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  })
);

interface HeatmapYearCellProps {
  date: string;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  hasBoth: boolean;
  isHighlighted: boolean;
  isNeutralZero: boolean;
  animClass: string;
  animDelayMs: number;
  ariaLabel: string;
  enabled: boolean;
  onCellEnter: (e: MouseEvent<HTMLButtonElement>) => void;
  onCellFocus: (e: FocusEvent<HTMLButtonElement>) => void;
  onCellLeave: () => void;
  onCellBlur: () => void;
  onCellClick: (e: MouseEvent<HTMLButtonElement>) => void;
  onCellKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

const HeatmapYearCell = memo(function HeatmapYearCell({
  date,
  level,
  hasBoth,
  isHighlighted,
  isNeutralZero,
  animClass,
  animDelayMs,
  ariaLabel,
  enabled,
  onCellEnter,
  onCellFocus,
  onCellLeave,
  onCellBlur,
  onCellClick,
  onCellKeyDown,
}: HeatmapYearCellProps) {
  const inlineStyle =
    enabled && animClass
      ? isNeutralZero
        ? { animationDelay: `${animDelayMs}ms`, backgroundColor: "var(--ea-surface-sunken)" }
        : { animationDelay: `${animDelayMs}ms` }
      : isNeutralZero
        ? { backgroundColor: "var(--ea-surface-sunken)" }
        : undefined;

  return (
    <button
      type="button"
      data-date={date}
      data-lvl={level}
      onMouseEnter={onCellEnter}
      onFocus={onCellFocus}
      onMouseLeave={onCellLeave}
      onBlur={onCellBlur}
      onClick={onCellClick}
      onKeyDown={onCellKeyDown}
      style={inlineStyle}
      aria-label={ariaLabel}
      className={cn(
        "ea-hm-cell ea-focus-outline relative w-full aspect-square min-h-[11px] rounded-[2.5px] cursor-pointer transition-[transform,filter] duration-[var(--duration-hover)] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-125 hover:brightness-110 hover:z-10 hover:ring-[1.5px] hover:ring-primary/80",
        animClass,
        hasBoth && "ring-1 ring-primary/50",
        isHighlighted &&
          "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)] z-10"
      )}
    />
  );
});

interface HeatmapMonthCellProps extends HeatmapYearCellProps {
  dayNum: number;
  textToneClass: string;
}

const HeatmapMonthCell = memo(function HeatmapMonthCell({
  date,
  dayNum,
  level,
  textToneClass,
  hasBoth,
  isHighlighted,
  isNeutralZero,
  animClass,
  animDelayMs,
  ariaLabel,
  enabled,
  onCellEnter,
  onCellFocus,
  onCellLeave,
  onCellBlur,
  onCellClick,
  onCellKeyDown,
}: HeatmapMonthCellProps) {
  const inlineStyle =
    enabled && animClass
      ? isNeutralZero
        ? { animationDelay: `${animDelayMs}ms`, backgroundColor: "var(--ea-surface-sunken)" }
        : { animationDelay: `${animDelayMs}ms` }
      : isNeutralZero
        ? { backgroundColor: "var(--ea-surface-sunken)" }
        : undefined;

  return (
    <button
      type="button"
      data-date={date}
      data-lvl={level}
      onMouseEnter={onCellEnter}
      onFocus={onCellFocus}
      onMouseLeave={onCellLeave}
      onBlur={onCellBlur}
      onClick={onCellClick}
      onKeyDown={onCellKeyDown}
      style={inlineStyle}
      aria-label={ariaLabel}
      className={cn(
        "ea-hm-cell ea-focus-outline relative h-8 sm:h-9 rounded-[var(--ea-radius-sm)] flex items-center justify-center text-[11px] font-semibold tabular-nums cursor-pointer transition-[transform,filter] duration-[var(--duration-hover)] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.08] hover:brightness-110 hover:z-10 hover:ring-[1.5px] hover:ring-primary/80",
        animClass,
        textToneClass,
        hasBoth && "ring-1 ring-primary/50",
        isHighlighted && "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)] z-10"
      )}
    >
      {dayNum}
      {hasBoth ? (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
        />
      ) : null}
    </button>
  );
});

function findRippleCoord(
  weeks: ReadonlyArray<{ cells: ReadonlyArray<HeatmapCell> }>,
  targetDate: string | null
): { wIdx: number; dIdx: number } | null {
  if (!targetDate) return null;
  for (let wIdx = 0; wIdx < weeks.length; wIdx++) {
    const cells = weeks[wIdx].cells;
    for (let dIdx = 0; dIdx < cells.length; dIdx++) {
      if (cells[dIdx].inRange && cells[dIdx].date === targetDate) {
        return { wIdx, dIdx };
      }
    }
  }
  return null;
}

export const ActivityHeatmap = memo(function ActivityHeatmap({
  dailySeries,
  currency,
  mode,
  monthKey,
  defaultSeries = "expense",
  series: controlledSeries,
  onSeriesChange,
  showSeriesToggle = true,
  showSummaryStats = true,
  variant,
  surface,
  selectedDate,
  rippleOriginDate = null,
  onSelectDate,
  loading = false,
  error,
  onRetry,
  className,
}: ActivityHeatmapProps) {
  const { enabled } = useMotionSafe();
  const instanceId = useId();
  const [internalSeries, setInternalSeries] = useState<HeatmapSeriesKind>(defaultSeries);
  const [seriesDir, setSeriesDir] = useState<1 | -1>(1);
  const [internalRippleDate, setInternalRippleDate] = useState<string | null>(null);
  const [rippleNonce, setRippleNonce] = useState(0);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HeatmapPopoverHandle>(null);

  const series = controlledSeries ?? internalSeries;
  const resolvedVariant = variant ?? surface ?? "default";
  const isNeutralSurface = resolvedVariant === "neutral";
  const activeRippleDate = selectedDate ?? rippleOriginDate ?? internalRippleDate;
  const todayIso = toIsoDate();

  useEffect(() => {
    const triggerDate = selectedDate ?? rippleOriginDate;
    if (!triggerDate) return;
    setRippleNonce((n) => n + 1);
  }, [selectedDate, rippleOriginDate]);

  useEffect(() => {
    popoverRef.current?.hideImmediate();
  }, [mode, monthKey]);

  const dailyLookup = useMemo(() => {
    const map = new Map<string, HeatmapDailyDatum>();
    for (const item of dailySeries) {
      const key = item.date.slice(0, 10);
      const prev = map.get(key);
      if (prev) {
        map.set(key, {
          date: key,
          earning: prev.earning + item.earning,
          expense: prev.expense + item.expense,
        });
      } else {
        map.set(key, {
          date: key,
          earning: item.earning,
          expense: item.expense,
        });
      }
    }
    return map;
  }, [dailySeries]);

  const grid = useMemo(
    () =>
      buildHeatmapGrid({
        dailySeries,
        series,
        mode,
        monthKey,
      }),
    [dailySeries, series, mode, monthKey]
  );

  const gridCellByDate = useMemo(() => {
    const map = new Map<string, HeatmapCell>();
    for (const week of grid.weeks) {
      for (const cell of week.cells) {
        if (cell.inRange) map.set(cell.date, cell);
      }
    }
    return map;
  }, [grid]);

  const inRangeDates = useMemo(() => Array.from(gridCellByDate.keys()), [gridCellByDate]);

  const summaryStats = useMemo(() => {
    let peakDate: string | null = null;
    let peakVal = 0;
    for (const week of grid.weeks) {
      for (const cell of week.cells) {
        if (!cell.inRange) continue;
        if (cell.value > peakVal) {
          peakVal = cell.value;
          peakDate = cell.date;
        }
      }
    }
    const avg = grid.activeDays > 0 ? Math.round(grid.totalValue / grid.activeDays) : 0;
    return {
      total: grid.totalValue,
      activeAvg: avg,
      peakDate,
      peakVal: grid.maxValue,
    };
  }, [grid]);

  const rippleCoord = useMemo(
    () => findRippleCoord(grid.weeks, activeRippleDate),
    [grid.weeks, activeRippleDate]
  );

  const zeroCurrencyLabel = useMemo(() => formatCurrency(0, currency), [currency]);

  const showPopoverForButton = useCallback(
    (btn: HTMLButtonElement) => {
      const date = btn.dataset.date;
      if (!date) return;
      const cell = gridCellByDate.get(date);
      if (!cell) return;
      const datum = dailyLookup.get(date);
      const rect = btn.getBoundingClientRect();
      popoverRef.current?.show({
        date: cell.date,
        weekdayLabel: cell.weekdayLabel,
        earning: datum?.earning ?? (series === "earning" ? cell.value : 0),
        expense: datum?.expense ?? (series === "expense" ? cell.value : 0),
        rect: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        },
      });
    },
    [gridCellByDate, dailyLookup, series]
  );

  const handleCellEnter = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      showPopoverForButton(e.currentTarget);
    },
    [showPopoverForButton]
  );

  const handleCellFocus = useCallback(
    (e: FocusEvent<HTMLButtonElement>) => {
      showPopoverForButton(e.currentTarget);
    },
    [showPopoverForButton]
  );

  const handleCellLeave = useCallback(() => {
    popoverRef.current?.scheduleHide(110);
  }, []);

  const handleCellBlur = useCallback(() => {
    popoverRef.current?.scheduleHide(40);
  }, []);

  const handleGridLeave = useCallback(() => {
    popoverRef.current?.scheduleHide(36);
  }, []);

  const handleGridBlur = useCallback((e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      popoverRef.current?.hideImmediate();
    }
  }, []);

  const handleCellClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      const date = e.currentTarget.dataset.date;
      if (!date) return;
      setInternalRippleDate(date);
      setRippleNonce((n) => n + 1);
      onSelectDate?.(date);
    },
    [onSelectDate]
  );

  const handleCellKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      const currentDate = e.currentTarget.dataset.date;
      if (!currentDate || inRangeDates.length === 0) return;

      let targetDate: string | null = null;
      if (e.key === "ArrowRight") {
        targetDate = mode === "year" ? addDaysIso(currentDate, 7) : addDaysIso(currentDate, 1);
      } else if (e.key === "ArrowLeft") {
        targetDate = mode === "year" ? addDaysIso(currentDate, -7) : addDaysIso(currentDate, -1);
      } else if (e.key === "ArrowDown") {
        targetDate = mode === "year" ? addDaysIso(currentDate, 1) : addDaysIso(currentDate, 7);
      } else if (e.key === "ArrowUp") {
        targetDate = mode === "year" ? addDaysIso(currentDate, -1) : addDaysIso(currentDate, -7);
      } else if (e.key === "Home") {
        targetDate = inRangeDates[0];
      } else if (e.key === "End") {
        targetDate = inRangeDates[inRangeDates.length - 1];
      }

      if (!targetDate) return;
      const btn = gridContainerRef.current?.querySelector<HTMLButtonElement>(
        `[data-date="${targetDate}"]`
      );
      if (btn) {
        e.preventDefault();
        btn.focus();
      }
    },
    [inRangeDates, mode]
  );

  if (loading) return <ChartSkeleton kind="heatmap" size="md" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} size="md" />;

  const hasAnyInYearOrSeries = dailySeries.some((d) => d.earning > 0 || d.expense > 0);
  if (dailySeries.length === 0 || !hasAnyInYearOrSeries) {
    return (
      <ChartEmptyState
        illustration="transactions"
        title="No calendar activity recorded yet"
        hint="Log income or expenses to illuminate your 365-day cash flow rhythm."
        actionLabel="Add a transaction"
        actionHref="/transactions"
        size="sm"
      />
    );
  }

  const ramp = series === "earning" ? EARNING_RAMP : EXPENSE_RAMP;
  const seriesLabel = series === "earning" ? "Earnings" : "Expenses";
  const seriesLower = seriesLabel.toLowerCase();

  return (
    <div
      className={cn("space-y-3", className)}
      data-chart-state="ready"
      data-hm-variant={resolvedVariant}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MotionTabPanel panelKey={series} direction={seriesDir}>
          <div className="text-xs text-[var(--ea-ink-secondary)] flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--ea-ink)] tabular-nums">
              <Money value={grid.totalValue} currency={currency} />
            </span>
            <span>
              {seriesLower} across {grid.activeDays} active{" "}
              {grid.activeDays === 1 ? "day" : "days"}
            </span>
          </div>
        </MotionTabPanel>

        {showSeriesToggle ? (
          <SegmentedControl
            layoutId={`hm-series-${mode}-${instanceId}`}
            value={series}
            onChange={(next) => {
              setSeriesDir(next === "earning" ? 1 : -1);
              if (controlledSeries === undefined) {
                setInternalSeries(next);
              }
              onSeriesChange?.(next);
            }}
            options={[
              { value: "expense", label: "EXPENSES" },
              { value: "earning", label: "EARNINGS" },
            ]}
          />
        ) : null}
      </div>

      <div
        ref={gridContainerRef}
        data-hm-series={series}
        style={{ contain: "layout style" }}
        className="ea-hm-scope relative"
      >
        <HeatmapPopover ref={popoverRef} currency={currency} todayIso={todayIso} enabled={enabled} />

        {/* Screen-reader live summary strictly out-of-flow so hovering never shifts grid geometry */}
        <div role="status" aria-live="polite" className="sr-only">
          {grid.maxValue === 0
            ? `No ${seriesLower} recorded in this range.`
            : `${seriesLabel} calendar active for ${grid.activeDays} days.`}
        </div>

        {mode === "year" ? (
          <div className="relative">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-4 bg-gradient-to-r from-[var(--ea-surface)] to-transparent lg:hidden"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[var(--ea-surface)] to-transparent lg:hidden"
              aria-hidden="true"
            />

            <div className="overflow-x-auto pb-1">
              <div className="flex w-full min-w-[840px] flex-col gap-1.5">
                {/* Positioned, collision-free month labels spanning full-width week columns */}
                {(() => {
                  const headers = computeHeatmapMonthHeaders(grid.weeks);
                  const weekCount = Math.max(1, grid.weeks.length);
                  return (
                    <div className="flex gap-2">
                      <div className="w-7 shrink-0" aria-hidden="true" />
                      <div className="relative flex-1 h-4 overflow-hidden text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                        {headers.map((h) => {
                          const spanCols = Math.max(2, Math.round(h.spanWidthPx / 16));
                          return (
                            <span
                              key={`${h.monthKey}-${h.weekIndex}`}
                              style={{
                                left: `${(h.weekIndex / weekCount) * 100}%`,
                                maxWidth: `${(spanCols / weekCount) * 100}%`,
                              }}
                              className="absolute top-0 whitespace-nowrap leading-none truncate"
                            >
                              {h.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-stretch gap-2">
                  {/* Full Mon-Sun weekday rail vertically synced to 7 equal rows */}
                  <div className="grid grid-rows-7 gap-1 w-7 shrink-0 text-[9.5px] font-medium text-[var(--ea-ink-muted)]">
                    {ROW_DAY_LABELS.map((lbl) => (
                      <span key={lbl} className="flex items-center leading-none">
                        {lbl}
                      </span>
                    ))}
                  </div>

                  {/* Week columns stretching seamlessly across full card width */}
                  <div
                    onMouseLeave={handleGridLeave}
                    onBlur={handleGridBlur}
                    style={{ gridTemplateColumns: `repeat(${grid.weeks.length}, minmax(0, 1fr))` }}
                    className={cn("grid flex-1 gap-1", enabled && "ea-heatmap-grid-enter")}
                  >
                    {grid.weeks.map((week, wIdx) => (
                      <div key={week.weekIndex} className="grid grid-rows-7 gap-1">
                        {week.cells.map((cell, dIdx) => {
                          if (!cell.inRange) {
                            return (
                              <span
                                key={cell.date}
                                className="w-full aspect-square min-h-[11px] opacity-0 pointer-events-none"
                              />
                            );
                          }
                          const datum = dailyLookup.get(cell.date);
                          const hasBoth = Boolean(datum && datum.earning > 0 && datum.expense > 0);
                          const isHighlighted =
                            cell.date === todayIso || cell.date === activeRippleDate;
                          const rippleDist =
                            rippleCoord !== null
                              ? Math.abs(wIdx - rippleCoord.wIdx) + Math.abs(dIdx - rippleCoord.dIdx)
                              : -1;
                          const isRippleHit =
                            enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 6;
                          const animClass = enabled && isRippleHit ? "ea-heatmap-cell-ripple" : "";
                          const animDelayMs = isRippleHit ? rippleDist * 22 : 0;
                          const ariaVal =
                            cell.value === 0 ? zeroCurrencyLabel : formatCurrency(cell.value, currency);
                          const ariaLabel = `${formatHeatmapAriaDateCached(cell.date)}, ${seriesLower} ${ariaVal}`;

                          return (
                            <HeatmapYearCell
                              key={isRippleHit ? `${cell.date}-r-${rippleNonce}` : cell.date}
                              date={cell.date}
                              level={cell.level}
                              hasBoth={hasBoth}
                              isHighlighted={isHighlighted}
                              isNeutralZero={isNeutralSurface && cell.level === 0}
                              animClass={animClass}
                              animDelayMs={animDelayMs}
                              ariaLabel={ariaLabel}
                              enabled={enabled}
                              onCellEnter={handleCellEnter}
                              onCellFocus={handleCellFocus}
                              onCellLeave={handleCellLeave}
                              onCellBlur={handleCellBlur}
                              onCellClick={handleCellClick}
                              onCellKeyDown={handleCellKeyDown}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Month calendar-aligned MON-SUN heatmap */
          <div className="space-y-2 overflow-hidden">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
              <span className="truncate">
                {new Date(`${(monthKey ?? todayIso.slice(0, 7))}-01T00:00:00Z`).toLocaleDateString(
                  "en-US",
                  {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }
                )}
              </span>
              <span className="shrink-0">MON–SUN CADENCE</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
              {ROW_DAY_LABELS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div
              className="grid grid-rows-[auto] gap-1.5"
              onMouseLeave={handleGridLeave}
              onBlur={handleGridBlur}
            >
              {(() => {
                const rowMajor: HeatmapCell[] = [];
                for (const w of grid.weeks) {
                  for (const c of w.cells) rowMajor.push(c);
                }
                const monthRippleIdx = activeRippleDate
                  ? rowMajor.findIndex((c) => c.inRange && c.date === activeRippleDate)
                  : -1;
                const originRow = monthRippleIdx >= 0 ? Math.floor(monthRippleIdx / 7) : -1;
                const originCol = monthRippleIdx >= 0 ? monthRippleIdx % 7 : -1;

                return (
                  <div
                    className={cn("grid grid-cols-7 gap-1.5", enabled && "ea-heatmap-grid-enter")}
                  >
                    {rowMajor.map((cell, idx) => {
                      if (!cell.inRange) {
                        return (
                          <div
                            key={`pad-${cell.date}`}
                            className="h-8 sm:h-9 rounded-[var(--ea-radius-sm)] bg-transparent pointer-events-none"
                          />
                        );
                      }
                      const datum = dailyLookup.get(cell.date);
                      const hasBoth = Boolean(datum && datum.earning > 0 && datum.expense > 0);
                      const isHighlighted =
                        cell.date === todayIso || cell.date === activeRippleDate;
                      const row = Math.floor(idx / 7);
                      const col = idx % 7;
                      const rippleDist =
                        originRow >= 0
                          ? Math.abs(row - originRow) + Math.abs(col - originCol)
                          : -1;
                      const isRippleHit =
                        enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 5;
                      const animClass = enabled && isRippleHit ? "ea-heatmap-cell-ripple" : "";
                      const animDelayMs = isRippleHit ? rippleDist * 28 : 0;
                      const textToneClass =
                        cell.level >= 4
                          ? series === "earning"
                            ? "text-[var(--ea-positive-ink)]"
                            : "text-[var(--ea-negative-ink)]"
                          : "text-[var(--ea-ink)]";
                      const ariaVal =
                        cell.value === 0 ? zeroCurrencyLabel : formatCurrency(cell.value, currency);
                      const ariaLabel = `${formatHeatmapAriaDateCached(cell.date)}, ${seriesLower} ${ariaVal}`;

                      return (
                        <HeatmapMonthCell
                          key={isRippleHit ? `${cell.date}-mr-${rippleNonce}` : cell.date}
                          date={cell.date}
                          dayNum={Number(cell.date.slice(-2))}
                          level={cell.level}
                          textToneClass={textToneClass}
                          hasBoth={hasBoth}
                          isHighlighted={isHighlighted}
                          isNeutralZero={isNeutralSurface && cell.level === 0}
                          animClass={animClass}
                          animDelayMs={animDelayMs}
                          ariaLabel={ariaLabel}
                          enabled={enabled}
                          onCellEnter={handleCellEnter}
                          onCellFocus={handleCellFocus}
                          onCellLeave={handleCellLeave}
                          onCellBlur={handleCellBlur}
                          onCellClick={handleCellClick}
                          onCellKeyDown={handleCellKeyDown}
                        />
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Period Summary Strip (Total, Active Average, Peak Day) */}
      {showSummaryStats ? (
        <div
          className={cn(
            "grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] px-3 py-2 text-xs",
            isNeutralSurface ? "bg-[var(--ea-surface-sunken)]/55" : "bg-[var(--ea-surface-2)]/35"
          )}
        >
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
              {mode === "month" ? "Month" : "Year"} Total
            </span>
            <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
              <Money value={summaryStats.total} currency={currency} />
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
              Active Daily Average
            </span>
            <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
              <Money value={summaryStats.activeAvg} currency={currency} />
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
              Peak Day
            </span>
            <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
              {summaryStats.peakDate ? (
                <>
                  <Money value={summaryStats.peakVal} currency={currency} compact /> (
                  {formatDisplayDate(summaryStats.peakDate)})
                </>
              ) : (
                "—"
              )}
            </span>
          </div>
        </div>
      ) : null}

      {/* Visible 5-step gradient legend with actual min -> mid -> max threshold ticks */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[10px] font-semibold text-[var(--ea-ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            Dual-stream ring
          </span>
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[2px] border-[1.5px] border-primary"
              aria-hidden="true"
            />
            Today
          </span>
        </div>
        <div className="flex flex-col items-end gap-1" data-heatmap-legend="scale">
          <div className="flex items-center gap-1.5">
            <span className="uppercase tracking-wider">Less</span>
            <div className="flex items-center overflow-hidden rounded-[3px] border border-[var(--ea-border)]">
              {([0, 1, 2, 3, 4, 5] as const).map((lvl) => (
                <span
                  key={lvl}
                  title={
                    lvl === 0
                      ? "No entries logged"
                      : `Up to ${formatCurrency(grid.stepThresholds[lvl - 1] ?? 0, currency)}`
                  }
                  style={
                    isNeutralSurface && lvl === 0
                      ? { backgroundColor: "var(--ea-surface-sunken)" }
                      : undefined
                  }
                  className={cn(
                    "h-3 w-4 transition-colors duration-[var(--duration-fx)]",
                    ramp[lvl]
                  )}
                />
              ))}
            </div>
            <span className="uppercase tracking-wider">More</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums text-[10px] font-medium text-[var(--ea-ink-secondary)]">
            <span>{formatCurrency(0, currency, { compact: true })}</span>
            <span aria-hidden="true">·</span>
            <span>
              {formatCurrency(grid.stepThresholds[2] ?? Math.round(grid.maxValue * 0.6), currency, {
                compact: true,
              })}
            </span>
            <span aria-hidden="true">→</span>
            <span className="font-semibold text-[var(--ea-ink)]">
              {formatCurrency(grid.maxValue, currency, { compact: true })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
