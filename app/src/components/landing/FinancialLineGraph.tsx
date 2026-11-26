"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowTrendingUpIcon } from "@heroicons/react/24/outline";

const CURVE_PATH =
  "M 14,168 C 68,158 106,138 152,126 S 228,96 278,76 S 356,52 402,38 S 452,24 486,18";

const DRAW_MS = 1000;
const HOLD_MS = 2000;
const COOLDOWN_MS = 500;

/**
 * Animated portfolio trajectory chart running an exact loop:
 * 1s draw-in -> 2s hold -> instant reset -> 0.5s cooldown.
 * Respects `prefers-reduced-motion` by displaying the static completed state.
 */
export function FinancialLineGraph() {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const prefersReduced = useReducedMotion();

  const [pathLength, setPathLength] = useState(0);
  const [inView, setInView] = useState(false);
  const [phase, setPhase] = useState<"idle" | "draw" | "hold" | "cooldown">("idle");
  const [dashOffset, setDashOffset] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      setPathLength(len);
      setDashOffset(prefersReduced ? 0 : len);
    }
  }, [prefersReduced]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReduced) {
      setTimeout(() => {
        setPhase("hold");
        setVisible(true);
        setDashOffset(0);
      }, 0);
      return;
    }
    if (!inView || pathLength === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("idle");
      setVisible(false);
      setDashOffset(pathLength);
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const cycle = () => {
      if (cancelled) return;
      setPhase("idle");
      setVisible(false);
      setDashOffset(pathLength);

      timerId = setTimeout(() => {
        if (cancelled) return;
        setPhase("draw");
        setVisible(true);
        setDashOffset(0);

        timerId = setTimeout(() => {
          if (cancelled) return;
          setPhase("hold");

          timerId = setTimeout(() => {
            if (cancelled) return;
            setVisible(false);
            setPhase("cooldown");
            setDashOffset(pathLength);

            timerId = setTimeout(() => {
              if (!cancelled) cycle();
            }, COOLDOWN_MS);
          }, HOLD_MS);
        }, DRAW_MS);
      }, 40);
    };

    cycle();
    return () => {
      cancelled = true;
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [inView, pathLength, prefersReduced]);

  return (
    <div ref={containerRef} className="relative h-64 w-full select-none">
      <div className="absolute inset-0 flex flex-col justify-between py-5">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-px w-full bg-[var(--ea-grid-line)]" />
        ))}
      </div>

      <svg
        viewBox="0 0 500 200"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ea-lp-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--ea-graph-start)" />
            <stop offset="100%" stopColor="var(--ea-graph-end)" />
          </linearGradient>
          <linearGradient id="ea-lp-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ea-graph-end)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--ea-graph-start)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d={`${CURVE_PATH} L 486,200 L 14,200 Z`}
          fill="url(#ea-lp-area)"
          style={{
            opacity: visible ? 1 : 0,
            transition: "opacity 120ms ease",
          }}
        />

        <path
          ref={pathRef}
          d={CURVE_PATH}
          fill="none"
          stroke="url(#ea-lp-line)"
          strokeWidth="3.5"
          strokeLinecap="round"
          style={{
            opacity: visible ? 1 : 0,
            strokeDasharray: pathLength || undefined,
            strokeDashoffset: dashOffset,
            transition:
              phase === "draw"
                ? "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1), opacity 80ms linear"
                : "opacity 80ms linear",
          }}
        />

        {visible && phase === "hold" ? (
          <circle cx="486" cy="18" r="5" fill="var(--ea-graph-end)" />
        ) : null}
      </svg>

      <div className="absolute right-3 top-3 rounded-xl ea-surface-elevated px-3.5 py-2.5 pointer-events-none">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
          Projected Portfolio
        </p>
        <p className="font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
          ৳3,420,800
        </p>
        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-accent-emerald">
          <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
          +21.4% 12M velocity
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-between px-3 text-[11px] font-semibold text-[var(--ea-ink-muted)]">
        <span>Q1</span>
        <span>Q2</span>
        <span>Q3</span>
        <span>Q4</span>
        <span>Now</span>
      </div>
    </div>
  );
}
