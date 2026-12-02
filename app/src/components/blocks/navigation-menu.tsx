"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { INSTANT_TRANSITION, popoverOriginVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface NavMenuItem {
  id: string;
  label: string;
  href?: string;
  children?: ReadonlyArray<{ label: string; href: string; description?: string }>;
}

export interface NavigationMenuBlockProps {
  items?: ReadonlyArray<NavMenuItem>;
  className?: string;
}

const DEFAULT_MENU: NavMenuItem[] = [
  { id: "how", label: "Workflow", href: "#how-it-works" },
  {
    id: "workspace",
    label: "Workspaces",
    children: [
      { label: "Dashboard", href: "/dashboard", description: "Live liquidity & monthly pace" },
      { label: "Monthly Envelopes", href: "/my-month", description: "Category caps with rollover" },
      { label: "Shared Tours", href: "/tours", description: "Equal & custom group settlement" },
    ],
  },
  { id: "blocks", label: "Blocks", href: "/blocks" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export function NavigationMenuBlock({
  items = DEFAULT_MENU,
  className,
}: NavigationMenuBlockProps) {
  const { enabled } = useMotionSafe();
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!openId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openId]);

  return (
    <nav
      aria-label="Primary navigation"
      className={cn("relative inline-flex flex-wrap items-center gap-1", className)}
    >
      {items.map((item) => {
        if (!item.children || item.children.length === 0) {
          return (
            <Link
              key={item.id}
              href={item.href ?? "#"}
              className="ea-focus-outline rounded-[var(--radius-pill)] px-3.5 py-1.5 text-sm font-medium text-[var(--ea-ink-secondary)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--ea-gold-soft)] hover:text-[var(--ea-ink)]"
            >
              {item.label}
            </Link>
          );
        }

        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="relative">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="ea-focus-outline inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-3.5 py-1.5 text-sm font-medium text-[var(--ea-ink-secondary)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--ea-gold-soft)] hover:text-[var(--ea-ink)] cursor-pointer"
            >
              <span>{item.label}</span>
              <ChevronDownIcon
                className={cn("h-3.5 w-3.5 transition-transform duration-150", isOpen ? "rotate-180" : "")}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {isOpen ? (
                <motion.div
                  role="menu"
                  variants={enabled ? popoverOriginVariants : undefined}
                  initial={enabled ? "hidden" : false}
                  animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                  exit={enabled ? "exit" : undefined}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  style={{ transformOrigin: "top left" }}
                  className="absolute left-0 top-full z-40 mt-2 w-72 rounded-[var(--ea-radius-lg)] ea-surface-elevated p-2 space-y-1 shadow-[var(--ea-elev-3)]"
                >
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      role="menuitem"
                      onClick={() => setOpenId(null)}
                      className="ea-focus-outline block rounded-[var(--ea-radius-md)] px-3 py-2 transition-colors hover:bg-[var(--ea-gold-soft)]"
                    >
                      <span className="block text-xs font-semibold text-[var(--ea-ink)]">
                        {child.label}
                      </span>
                      {child.description ? (
                        <span className="block text-[length:var(--text-caption)] text-[var(--ea-ink-muted)]">
                          {child.description}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}
