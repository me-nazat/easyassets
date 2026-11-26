"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { INSTANT_TRANSITION, listItem, modalPanelVariants, MOTION, resolveMotionVariant, staggerFast } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  href?: string;
  keywords?: string;
  action?: () => void;
}

const DEFAULT_COMMANDS: CommandItem[] = [
  { id: "dash", label: "Dashboard", group: "Navigation", href: "/dashboard", keywords: "home overview kpi" },
  { id: "overview", label: "Executive Overview", group: "Navigation", href: "/overview", keywords: "health score summary" },
  { id: "mymonth", label: "My Month Calendar", group: "Navigation", href: "/my-month", keywords: "calendar heatmap day" },
  { id: "tx", label: "Transactions Ledger", group: "Navigation", href: "/transactions", keywords: "expenses income ledger" },
  { id: "budget", label: "Budgets", group: "Navigation", href: "/budget", keywords: "limits spending rollover" },
  { id: "coach", label: "AI Financial Coach", group: "Intelligence", href: "/chat", keywords: "ai chat assistant advisor" },
  { id: "forecast", label: "What-If Forecast Simulator", group: "Intelligence", href: "/forecast", keywords: "simulator projection" },
  { id: "fire", label: "FIRE Planner", group: "Wealth", href: "/fire", keywords: "retirement financial independence" },
  { id: "networth", label: "Net Worth & Accounts", group: "Wealth", href: "/networth", keywords: "assets liabilities" },
  { id: "accounts", label: "Accounts", group: "Wealth", href: "/accounts", keywords: "wallets bank cards" },
  { id: "goals", label: "Savings Goals", group: "Wealth", href: "/goals", keywords: "targets milestones" },
  { id: "investments", label: "Investments", group: "Wealth", href: "/investments", keywords: "stocks etf crypto" },
  { id: "debts", label: "Debt Payoff Planner", group: "Wealth", href: "/debts", keywords: "avalanche snowball loans" },
  { id: "subs", label: "Subscriptions & Recurring", group: "Automation", href: "/recurring-subscriptions", keywords: "bills renewals" },
  { id: "splits", label: "Bill Splitter", group: "Collaboration", href: "/bill-split", keywords: "split expenses friends" },
  { id: "tours", label: "Trip Budget Manager", group: "Collaboration", href: "/tours", keywords: "group trip travel" },
  { id: "household", label: "Household Space", group: "Collaboration", href: "/household", keywords: "family roommates" },
  { id: "settings", label: "Settings & Security", group: "System", href: "/settings", keywords: "2fa passkey sessions theme currency" },
];

export function CommandPalette({
  open,
  onClose,
  extraItems = [],
}: {
  open: boolean;
  onClose: () => void;
  extraItems?: CommandItem[];
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo(() => {
    const all = [...extraItems, ...DEFAULT_COMMANDS];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false)
    );
  }, [extraItems, query]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery("");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        const chosen = items[activeIndex];
        onClose();
        if (chosen.action) chosen.action();
        else if (chosen.href) router.push(chosen.href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, activeIndex, onClose, router]);

  const panelVariants = resolveMotionVariant(modalPanelVariants, reduced, "opacity");
  const containerVariants = resolveMotionVariant(staggerFast, reduced, "opacity");
  const itemVariants = resolveMotionVariant(listItem, reduced, "opacity");

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? INSTANT_TRANSITION
                : { duration: MOTION.durations.small, ease: MOTION.easings.standard }
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
          />

          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[var(--ea-radius-lg)] ea-surface-elevated"
          >
            <div className="flex items-center gap-3 border-b border-[var(--ea-divider)] px-4 py-3.5">
              <MaterialIcon name="search" size={20} className="text-[var(--ea-ink-muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a route, tool, or setting..."
                className="w-full bg-transparent text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)] focus:outline-none"
              />
              <kbd className="rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ea-ink-muted)]">
                ESC
              </kbd>
            </div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="max-h-80 overflow-y-auto p-2"
            >
              {items.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--ea-ink-muted)]">
                  No matching routes or actions.
                </p>
              ) : (
                items.map((item, idx) => {
                  const selected = idx === activeIndex;
                  const capped = idx < MOTION.stagger.maxRowStagger;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      variants={capped ? itemVariants : undefined}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onClose();
                        if (item.action) item.action();
                        else if (item.href) router.push(item.href);
                      }}
                      className={cn(
                        "group flex w-full items-center justify-between rounded-[var(--radius-control)] px-3.5 py-2.5 text-left text-sm cursor-pointer transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                        selected
                          ? "bg-primary/12 text-[var(--ea-primary-text)]"
                          : "text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)] w-24 shrink-0">
                          {item.group}
                        </span>
                        <span className="font-medium truncate">{item.label}</span>
                      </div>
                      <MaterialIcon
                        name="arrow_forward"
                        size={20}
                        className="opacity-70 transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </motion.button>
                  );
                })
              )}
            </motion.div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
