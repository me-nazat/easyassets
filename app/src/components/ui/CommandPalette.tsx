"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

export interface CommandItem {
  id: string;
  label: string;
  group: "Navigation" | "Actions" | "Recent transactions";
  href?: string;
  keywords?: string;
  meta?: string;
  icon?: string;
  action?: () => void;
}

const NAV_COMMANDS: CommandItem[] = [
  { id: "dash", label: "Dashboard", group: "Navigation", href: "/dashboard", icon: "grid_view", keywords: "home networth kpi" },
  { id: "overview", label: "Overview", group: "Navigation", href: "/overview", icon: "monitoring", keywords: "health score sankey summary" },
  { id: "mymonth", label: "My Month Calendar", group: "Navigation", href: "/my-month", icon: "calendar_month", keywords: "calendar heatmap day" },
  { id: "tx", label: "Transactions Ledger", group: "Navigation", href: "/transactions", icon: "receipt_long", keywords: "expenses income ledger" },
  { id: "budget", label: "Budgets & Guardrails", group: "Navigation", href: "/budget", icon: "pie_chart", keywords: "limits spending rollover" },
  { id: "coach", label: "AI Financial Coach", group: "Navigation", href: "/chat", icon: "chat", keywords: "ai chat assistant advisor" },
  { id: "analytics", label: "Analytics & Cohort Benchmarks", group: "Navigation", href: "/analytics", icon: "bar_chart", keywords: "charts trends radar cohort percentile benchmark" },
  { id: "reports", label: "Reports & Exports", group: "Navigation", href: "/reports", icon: "summarize", keywords: "pdf excel snapshot" },
  { id: "forecast", label: "What-If Forecast", group: "Navigation", href: "/forecast", icon: "trending_up", keywords: "simulator projection" },
  { id: "fire", label: "FIRE Planner", group: "Navigation", href: "/fire", icon: "local_fire_department", keywords: "retirement financial independence" },
  { id: "accounts", label: "Accounts", group: "Navigation", href: "/accounts", icon: "account_balance_wallet", keywords: "wallets bank cards bkash" },
  { id: "networth", label: "Net Worth & Balance Sheet", group: "Navigation", href: "/networth", icon: "balance", keywords: "assets liabilities" },
  { id: "goals", label: "Savings & Wealth Goals", group: "Navigation", href: "/goals", icon: "flag", keywords: "targets milestones wealth" },
  { id: "investments", label: "Investments", group: "Navigation", href: "/investments", icon: "work", keywords: "stocks etf sukuk" },
  { id: "debts", label: "Debt Payoff Planner", group: "Navigation", href: "/debts", icon: "calculate", keywords: "avalanche snowball loans" },
  { id: "subs", label: "Subscriptions & Recurring", group: "Navigation", href: "/recurring-subscriptions", icon: "autorenew", keywords: "bills renewals" },
  { id: "splits", label: "Bill Splitter", group: "Navigation", href: "/bill-split", icon: "group", keywords: "split expenses friends" },
  { id: "tours", label: "Trip Budgets", group: "Navigation", href: "/tours", icon: "luggage", keywords: "group trip travel" },
  { id: "household", label: "Household Space", group: "Navigation", href: "/household", icon: "home", keywords: "family roommates" },
  { id: "bank-import", label: "Bank CSV Import", group: "Navigation", href: "/bank-import", icon: "upload_file", keywords: "csv import bank" },
  { id: "rules", label: "Automation Rules", group: "Navigation", href: "/automation-rules", icon: "tune", keywords: "auto categorize rules" },
  { id: "tax", label: "Tax Center", group: "Navigation", href: "/tax-center", icon: "percent", keywords: "tax deductions" },
  { id: "documents", label: "Document Vault", group: "Navigation", href: "/documents", icon: "folder", keywords: "receipts files vault" },
  { id: "achievements", label: "Milestones", group: "Navigation", href: "/achievements", icon: "emoji_events", keywords: "badges streaks" },
  { id: "history", label: "Activity History", group: "Navigation", href: "/history", icon: "history", keywords: "audit log" },
  { id: "notifications", label: "Notifications", group: "Navigation", href: "/notifications", icon: "notifications", keywords: "alerts" },
  { id: "settings", label: "Settings & Security", group: "Navigation", href: "/settings", icon: "verified_user", keywords: "2fa passkey sessions theme currency" },
];

interface CachedTx {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
}

export function CommandPalette({
  open,
  onClose,
  extraItems = [],
  onQuickAdd,
}: {
  open: boolean;
  onClose: () => void;
  extraItems?: CommandItem[];
  onQuickAdd?: () => void;
}) {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { user, currency, privacyMode, setPrivacyMode, toggleTheme, locale, setLocale } = useApp();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  const { data: txCache } = useSWR<{ transactions: CachedTx[] }>(
    user ? "/api/transactions" : null
  );

  const recentTxCommands: CommandItem[] = useMemo(() => {
    const list = user
      ? (txCache?.transactions ?? []).slice(0, 5)
      : buildGuestPreviewSummary(currency).periodTransactions.slice(0, 4).map((t) => ({
          id: t.id,
          type: t.type,
          amountMajor: t.amount,
          currency: t.currency,
          category: t.category,
          description: t.description,
          date: t.date,
        }));

    return list.map((tx) => ({
      id: `recent-tx-${tx.id}`,
      label: tx.description || tx.category,
      group: "Recent transactions" as const,
      href: "/transactions",
      icon: "receipt_long",
      keywords: `${tx.category} ${tx.date} transaction`,
      meta: `${tx.type === "earning" ? "+" : "−"}${formatCurrency(tx.amountMajor, tx.currency || currency)} · ${tx.date}`,
    }));
  }, [user, txCache, currency]);

  const actionCommands: CommandItem[] = useMemo(
    () => [
      ...(onQuickAdd
        ? [
            {
              id: "act-quick-add",
              label: "Log New Transaction",
              group: "Actions" as const,
              icon: "add_circle",
              keywords: "add expense income entry",
              action: onQuickAdd,
            },
          ]
        : []),
      {
        id: "act-privacy",
        label: privacyMode ? "Reveal Currency Amounts" : "Hide Currency Amounts (Privacy)",
        group: "Actions" as const,
        icon: privacyMode ? "visibility" : "visibility_off",
        keywords: "privacy blur mask amounts",
        action: () => setPrivacyMode(!privacyMode),
      },
      {
        id: "act-theme",
        label: "Switch Light / Dark Workspace",
        group: "Actions" as const,
        icon: "contrast",
        keywords: "dark light mode theme",
        action: () => toggleTheme(),
      },
      {
        id: "act-locale",
        label: locale === "en" ? "Switch Language to বাংলা" : "Switch Language to English",
        group: "Actions" as const,
        icon: "translate",
        keywords: "language bangla english locale",
        action: () => setLocale(locale === "en" ? "bn" : "en"),
      },
    ],
    [onQuickAdd, privacyMode, setPrivacyMode, toggleTheme, locale, setLocale]
  );

  const items = useMemo(() => {
    const all = [...actionCommands, ...recentTxCommands, ...extraItems, ...NAV_COMMANDS];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.meta?.toLowerCase().includes(q) ?? false) ||
        (item.keywords?.toLowerCase().includes(q) ?? false)
    );
  }, [actionCommands, recentTxCommands, extraItems, query]);

  const groupedSections = useMemo(() => {
    const order: Array<CommandItem["group"]> = ["Actions", "Recent transactions", "Navigation"];
    const sections: Array<{ group: string; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
    let flatIndex = 0;
    const byGroup = new Map<string, CommandItem[]>();
    for (const it of items) {
      const arr = byGroup.get(it.group) ?? [];
      arr.push(it);
      byGroup.set(it.group, arr);
    }
    for (const grp of order) {
      const grpItems = byGroup.get(grp);
      if (grpItems && grpItems.length > 0) {
        sections.push({
          group: grp,
          items: grpItems.map((item) => ({ item, flatIndex: flatIndex++ })),
        });
      }
    }
    return sections;
  }, [items]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const el = itemRefs.current.get(activeIndex);
    if (el) {
      el.scrollIntoView({ block: "nearest", behavior: enabled ? "smooth" : "auto" });
    }
  }, [activeIndex, enabled]);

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

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[11vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
        >
          <motion.div
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={enabled ? { opacity: 0 } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.small, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
          />

          <motion.div
            initial={enabled ? { opacity: 0, scale: 0.96, y: -6 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={enabled ? { opacity: 0, scale: 0.97, y: -4, transition: { duration: MOTION.durations.exitSmall } } : undefined}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[var(--ea-radius-lg)] ea-surface-elevated"
          >
            <div className="flex items-center gap-3 border-b border-[var(--ea-divider)] px-4 py-3.5">
              <MaterialIcon name="search" size={20} className="text-[var(--ea-ink-muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a route, action, or recent transaction..."
                className="w-full bg-transparent text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)] focus:outline-none"
              />
              <kbd className="rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ea-ink-muted)]">
                ESC
              </kbd>
            </div>

            <LayoutGroup id="cmd-palette-list">
              <motion.div
                layout={enabled ? "size" : false}
                transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                className="max-h-80 overflow-y-auto p-2 space-y-3"
              >
                {items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--ea-ink-muted)]">
                    No matching routes, actions, or recent entries.
                  </p>
                ) : (
                  groupedSections.map((section) => (
                    <motion.div
                      key={section.group}
                      layout={enabled ? "position" : false}
                      className="space-y-1"
                    >
                      <p className="px-3 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                        {section.group}
                      </p>
                      {section.items.map(({ item, flatIndex }) => {
                        const selected = flatIndex === activeIndex;
                        const delay =
                          flatIndex < MOTION.stagger.maxRowStagger ? flatIndex * 0.018 : 0;
                        return (
                          <motion.button
                            key={item.id}
                            ref={(el) => {
                              if (el) itemRefs.current.set(flatIndex, el);
                              else itemRefs.current.delete(flatIndex);
                            }}
                            layout={enabled ? "position" : false}
                            initial={enabled ? { opacity: 0, y: 6 } : false}
                            animate={{ opacity: 1, y: 0 }}
                            whileHover={enabled ? { x: 2, transition: SPRINGS.snappy } : undefined}
                            whileTap={enabled ? { scale: 0.99, transition: SPRINGS.snappy } : undefined}
                            transition={enabled ? { ...SPRINGS.snappy, delay } : INSTANT_TRANSITION}
                            type="button"
                            onMouseEnter={() => {
                              setActiveIndex(flatIndex);
                              if (item.href) router.prefetch(item.href);
                            }}
                            onFocus={() => {
                              setActiveIndex(flatIndex);
                              if (item.href) router.prefetch(item.href);
                            }}
                            onClick={() => {
                              onClose();
                              if (item.action) item.action();
                              else if (item.href) router.push(item.href);
                            }}
                            className={cn(
                              "relative group flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm cursor-pointer transition-colors duration-150",
                              "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                              selected ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink)]"
                            )}
                          >
                            {selected ? (
                              <motion.span
                                layoutId={enabled ? "cmd-active-pill" : undefined}
                                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                                className="absolute inset-0 rounded-[var(--radius-control)] bg-primary/12 border border-primary/25"
                              />
                            ) : null}
                            <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                              {item.icon ? (
                                <MaterialIcon
                                  name={item.icon}
                                  size={20}
                                  className={selected ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink-muted)]"}
                                />
                              ) : null}
                              <span className="font-medium truncate">{item.label}</span>
                            </div>
                            <div className="relative z-10 flex items-center gap-2 shrink-0">
                              {item.meta ? (
                                <span className="text-xs tabular-nums text-[var(--ea-ink-muted)]">
                                  {item.meta}
                                </span>
                              ) : null}
                              <MaterialIcon
                                name="arrow_forward"
                                size={20}
                                className="opacity-65 transition-transform duration-150 group-hover:translate-x-0.5"
                              />
                            </div>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  ))
                )}
              </motion.div>
            </LayoutGroup>

            {/* Footer keyboard hints */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ea-divider)] bg-[var(--ea-surface)] px-4 py-2 text-[11px] text-[var(--ea-ink-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.2 text-[10px]">↑↓</kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.2 text-[10px]">↵</kbd>
                  Open
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.2 text-[10px]">ESC</kbd>
                  Close
                </span>
              </div>
              <span className="tabular-nums">{items.length} results</span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
