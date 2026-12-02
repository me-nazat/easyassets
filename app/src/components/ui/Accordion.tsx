"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AppIcon } from "./Icon";

export interface AccordionItemData {
  id: string;
  title: string;
  subtitle?: string;
  content: ReactNode;
}

export function Accordion({
  items,
  defaultOpenId,
  allowMultiple = false,
  className,
}: {
  items: ReadonlyArray<AccordionItemData>;
  defaultOpenId?: string;
  allowMultiple?: boolean;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const [openIds, setOpenIds] = useState<string[]>(() => (defaultOpenId ? [defaultOpenId] : []));

  function toggle(id: string) {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (isOpen) return prev.filter((item) => item !== id);
      return allowMultiple ? [...prev, id] : [id];
    });
  }

  return (
    <div
      className={cn(
        "divide-y divide-[var(--ea-divider)] rounded-[var(--radius-card)] border border-[var(--ea-border)] bg-[var(--ea-surface)] overflow-hidden",
        className
      )}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(item.id)}
              className="ea-focus-outline flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors duration-[var(--duration-hover)] hover:bg-[var(--ea-surface-hover)] cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{item.title}</p>
                {item.subtitle ? (
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">{item.subtitle}</p>
                ) : null}
              </div>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="shrink-0 text-[var(--ea-ink-muted)]"
              >
                <AppIcon name="expand_more" size={20} />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  key="content"
                  initial={enabled ? { opacity: 0, height: 0 } : false}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={enabled ? { opacity: 0, height: 0 } : undefined}
                  transition={
                    enabled
                      ? { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut }
                      : INSTANT_TRANSITION
                  }
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-1 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                    {item.content}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
