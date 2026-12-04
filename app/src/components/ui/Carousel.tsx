"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { IconButton } from "./Button";
import { AppIcon } from "./Icon";

export function Carousel({
  slides,
  className,
}: {
  slides: ReadonlyArray<{ id: string; content: ReactNode }>;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);

  if (slides.length === 0) return null;
  const safeIndex = index % slides.length;

  function step(delta: -1 | 1) {
    setDir(delta);
    setIndex((cur) => (cur + delta + slides.length) % slides.length);
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative overflow-hidden rounded-[var(--ea-radius-lg)] border border-[var(--ea-gold-border)] bg-[var(--ea-surface)] p-4 shadow-[var(--ea-elev-1)] ea-liquid-sheen">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.div
            key={slides[safeIndex].id}
            custom={dir}
            initial={enabled ? { opacity: 0, x: dir * 24 } : false}
            animate={{ opacity: 1, x: 0 }}
            exit={enabled ? { opacity: 0, x: dir * -24 } : undefined}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          >
            {slides[safeIndex].content}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => {
                setDir(idx >= safeIndex ? 1 : -1);
                setIndex(idx);
              }}
              className={cn(
                "ea-focus-outline h-2 rounded-[var(--radius-pill)] transition-all duration-[var(--duration-hover)] cursor-pointer",
                idx === safeIndex ? "w-6 bg-[var(--ea-ink)]" : "w-2 bg-[var(--ea-border-strong)] hover:bg-[var(--ea-ink-muted)]"
              )}
            />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <IconButton label="Previous slide" onClick={() => step(-1)} className="h-8 w-8">
            <AppIcon name="chevron_left" size={16} />
          </IconButton>
          <IconButton label="Next slide" onClick={() => step(1)} className="h-8 w-8">
            <AppIcon name="chevron_right" size={16} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
