"use client";

/**
 * Principle 5 — Rubber banding
 * Rule: "Pull past the end and it stretches, then springs back."
 */

import type { ReactNode } from "react";
import { RubberBandScroll } from "@/components/ui/motion-primitives";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface RubberBandProps {
  principle?: "rubber-banding";
  axis?: "x" | "y";
  maxStretch?: number;
  className?: string;
  children: ReactNode;
}

export function RubberBand({
  principle: principleKey = "rubber-banding",
  axis = "y",
  maxStretch = 28,
  className,
  children,
}: RubberBandProps) {
  const { active } = usePrincipledMotion(principleKey);

  return (
    <div data-principle={principleKey} className="contents">
      <RubberBandScroll
        axis={axis}
        maxStretch={active ? maxStretch : 0}
        className={className}
      >
        {children}
      </RubberBandScroll>
    </div>
  );
}
