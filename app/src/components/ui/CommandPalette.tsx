"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { getRecentInteractionOrigin } from "@/lib/origin-tracker";
import { recordVisitFrequency } from "@/lib/visit-frequency";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { RubberBandScroll } from "./motion-primitives";

const CORE_NAV_IDS = new Set(["dash", "tx", "mymonth", "analytics", "reports", "coach"]);

export interface CommandItem {
  id: string;
  label: string;
  group: "Navigation" | "Actions" | "Recent transactions";
  href?: string;
  keywords?: string;
  meta?: string;
  icon?: string;
  disabled?: boolean;
  action?: () => void;
}

const NAV_COMMANDS: CommandItem[] = [
  { id: "dash", label: "Dashboard", group: "Navigation", href: "/dashboard", icon: "grid_view", keywords: "home networth kpi" },
  { id: "mymonth", label: "My Month Calendar", group: "Navigation", href: "/my-month", icon: "calendar_month", keywords: "calendar heatmap day" },
  { id: "tx", label: "Transactions Ledger", group: "Navigation", href: "/transactions", icon: "receipt_long", keywords: "expenses income ledger" },
  { id: "budget", label: "Budgets & Guardrails", group: "Navigation", href: "/budget", icon: "pie_chart", keywords: "limits spending rollover" },
  { id: "coach", label: "AI Financial Coach", group: "Navigation", href: "/chat", icon: "chat", keywords: "ai chat assistant advisor" },
  { id: "analytics", label: "Analytics & Targets", group: "Navigation", href: "/analytics", icon: "bar_chart", keywords: "overview health score sankey summary calendar heatmap charts trends radar savings targets emergency benchmark" },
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
  { id: "motion-lab", label: "Motion Lab (19 Principles)", group: "Navigation", href: "/motion-lab", icon: "auto_awesome", keywords: "animation ux principles showcase" },
  { id: "blocks", label: "Block Catalogue", group: "Navigation", href: "/blocks", icon: "grid_view", keywords: "ui components primitives" },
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
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  extraItems?: CommandItem[];
  onQuickAdd?: () => void;
  loading?: boolean;
}) {
  const router = useRouter();
  const { enabled, skipEntrance } = useMotionSafe({
    frequencyKey: "ui:command-palette",
    threshold: 3,
  });
  const { user, currency, privacyMode, setPrivacyMode, toggleTheme, locale, setLocale } = useAppCore();
  const [query, setQuery] = useState("");
  const [showAllRoutes, setShowAllRoutes] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const prevActiveIndexRef = useRef(0);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    let nextOrigin = "top center";
    const recentOrigin = getRecentInteractionOrigin(650);
    const triggerEl =
      (document.querySelector('[data-command-palette-trigger="true"]') as HTMLElement | null) ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (typeof window !== "undefined") {
      const panelWidth = Math.min(window.innerWidth - 32, 576);
      const panelLeft = (window.innerWidth - panelWidth) / 2;
      const panelTop = window.innerHeight * 0.11;
      if (recentOrigin) {
        const ox = Math.max(-panelWidth * 0.5, Math.min(panelWidth * 1.5, recentOrigin.x - panelLeft));
        const oy = Math.max(-panelTop, Math.min(240, recentOrigin.y - panelTop));
        nextOrigin = `${Math.round(ox)}px ${Math.round(oy)}px`;
      } else if (triggerEl) {
        const rect = triggerEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ox = Math.max(-panelWidth * 0.5, Math.min(panelWidth * 1.5, rect.left + rect.width / 2 - panelLeft));
          const oy = Math.max(-panelTop, Math.min(240, rect.top + rect.height / 2 - panelTop));
          nextOrigin = `${Math.round(ox)}px ${Math.round(oy)}px`;
        }
      }
    }
    panel.style.transformOrigin = nextOrigin;
  }, [open]);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowAllRoutes(false);
      return;
    }
    recordVisitFrequency("ui:command-palette");
  }, [open]);

  const { data: txCache } = useSWR<{ transactions: CachedTx[] }>(
    user && open ? "/api/transactions" : null
  );

  const recentTxCommands: CommandItem[] = useMemo(() => {
    if (!open) return [];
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
  }, [open, user, txCache, currency]);

  const actionCommands: CommandItem[] = useMemo(() => {
    if (!open) return [];
    return [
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
    ];
  }, [open, onQuickAdd, privacyMode, setPrivacyMode, toggleTheme, locale, setLocale]);

  const items = useMemo(() => {
    if (!open) return [];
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
  }, [open, actionCommands, recentTxCommands, extraItems, query]);

  const groupedSections = useMemo(() => {
    if (!open) return [];
    const hasQuery = query.trim().length > 0;
    const renderItems =
      hasQuery || showAllRoutes
        ? items
        : [
            ...actionCommands.slice(0, 4),
            ...recentTxCommands.slice(0, 3),
            ...NAV_COMMANDS.filter((c) => CORE_NAV_IDS.has(c.id)),
          ];
    const order: Array<CommandItem["group"]> = ["Actions", "Recent transactions", "Navigation"];
    const sections: Array<{ group: string; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
    let flatIndex = 0;
    const byGroup = new Map<string, CommandItem[]>();
    for (const it of renderItems) {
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
  }, [open, showAllRoutes, query, items, actionCommands, recentTxCommands]);

  const visibleItems = useMemo(
    () => groupedSections.flatMap((s) => s.items.map((entry) => entry.item)),
    [groupedSections]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveIndex(0);
    prevActiveIndexRef.current = 0;
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    if (activeIndex === 0 && prevActiveIndexRef.current === 0) return;
    prevActiveIndexRef.current = activeIndex;
    const el = listContainerRef.current?.querySelector<HTMLButtonElement>(
      `[data-flat-index="${activeIndex}"]`
    );
    if (el) {
      el.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }, [open, activeIndex]);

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
        setActiveIndex((prev) => (visibleItems.length ? (prev + 1) % visibleItems.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          visibleItems.length ? (prev - 1 + visibleItems.length) % visibleItems.length : 0
        );
      } else if (e.key === "Enter" && visibleItems[activeIndex]) {
        e.preventDefault();
        const chosen = visibleItems[activeIndex];
        onClose();
        if (chosen.action) chosen.action();
        else if (chosen.href) {
          router.push(chosen.href);
          window.setTimeout(() => document.getElementById("main-content")?.focus(), 140);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, visibleItems, activeIndex, onClose, router]);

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
            exit={
              enabled
                ? {
                  opacity: 0,
                  transition: { duration: MOTION.durations.exitFeedback, ease: MOTION.easings.standard },
                }
                : undefined
            }
            transition={
              enabled
                ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)]"
          />

          <motion.div
            ref={panelRef}
            initial={enabled ? { opacity: 0, scale: 0.94, y: -6 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              enabled
                ? { opacity: 0, scale: 0.95, y: -4, transition: { duration: MOTION.durations.exitFeedback } }
                : undefined
            }
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            aria-busy={loading || undefined}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[var(--ea-radius-lg)] ea-glass ea-foil-border"
          >
            <div className="flex items-center gap-3 border-b border-[var(--ea-divider)] px-4 py-3.5 transition-colors focus-within:border-[var(--ea-gold-border)]">
              <MaterialIcon name="search" size={20} className="text-[var(--ea-ink-muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a route, action, or recent transaction..."
                className="w-full bg-transparent text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)] focus:outline-none"
              />
              <kbd className="rounded-[var(--ea-radius-sm)] border border-[var(--ea-gold-border)]/45 bg-[var(--ea-surface-2)]/75 px-2 py-0.5 text-[10px] font-semibold text-[var(--ea-ink-muted)]">
                ESC
              </kbd>
            </div>

            <LayoutGroup id="cmd-palette-list">
              <RubberBandScroll data-lenis-prevent className="max-h-80 overflow-y-auto p-2">
                <div ref={listContainerRef} className="space-y-3">
                {loading ? (
                  <div className="space-y-2 p-2">
                    <div className="h-10 rounded-[var(--radius-control)] ea-skeleton" />
                    <div className="h-10 rounded-[var(--radius-control)] ea-skeleton" />
                    <div className="h-10 rounded-[var(--radius-control)] ea-skeleton" />
                    <div className="h-10 rounded-[var(--radius-control)] ea-skeleton" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--ea-ink-muted)]">
                    No matching routes, actions, or recent entries.
                  </p>
                ) : (
                  groupedSections.map((section) => (
                    <div key={section.group} className="space-y-1">
                      <p className="px-3 pt-1 ea-eyebrow text-[var(--ea-ink-muted)]">
                        {section.group}
                      </p>
                      {section.items.map(({ item, flatIndex }) => {
                        const selected = flatIndex === activeIndex;
                        const animateStagger = enabled && !skipEntrance && flatIndex < 8;
                        const rowBody = (
                          <>
                            {selected ? (
                              <motion.span
                                layoutId={enabled ? "cmd-active-pill" : undefined}
                                transition={enabled ? SPRINGS.liquid : INSTANT_TRANSITION}
                                className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--ea-gold-soft)] border border-[var(--ea-gold-border)] shadow-[var(--ea-gold-glow)]"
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
                              {selected ? (
                                <motion.span
                                  initial={enabled ? { opacity: 0, x: -4 } : false}
                                  animate={{ opacity: 0.85, x: 0 }}
                                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                                  className="inline-flex"
                                >
                                  <MaterialIcon name="arrow_forward" size={20} />
                                </motion.span>
                              ) : null}
                            </div>
                          </>
                        );
                        const isItemDisabled = Boolean(item.disabled);
                        const sharedClass = cn(
                          "ea-focus-outline relative group flex w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm transition-[transform,color] duration-[var(--duration-hover)]",
                          isItemDisabled
                            ? "opacity-45 cursor-not-allowed text-[var(--ea-ink-muted)]"
                            : "cursor-pointer hover:translate-x-0.5 active:scale-[0.985]",
                          !isItemDisabled && (selected ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink)]")
                        );
                        const handlePick = () => {
                          if (isItemDisabled) return;
                          onClose();
                          if (item.action) item.action();
                          else if (item.href) {
                            router.push(item.href);
                            window.setTimeout(() => document.getElementById("main-content")?.focus(), 140);
                          }
                        };
                        const handleFocusIndex = () => {
                          if (isItemDisabled) return;
                          setActiveIndex(flatIndex);
                          if (item.href) router.prefetch(item.href);
                        };
                        if (!animateStagger) {
                          return (
                            <button
                              key={item.id}
                              data-flat-index={flatIndex}
                              type="button"
                              disabled={isItemDisabled}
                              onMouseEnter={handleFocusIndex}
                              onFocus={handleFocusIndex}
                              onClick={handlePick}
                              className={sharedClass}
                            >
                              {rowBody}
                            </button>
                          );
                        }
                        return (
                          <motion.button
                            key={item.id}
                            data-flat-index={flatIndex}
                            type="button"
                            disabled={isItemDisabled}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: MOTION.durations.small,
                              delay: flatIndex * MOTION.stagger.fast,
                              ease: MOTION.easings.emphasized,
                            }}
                            onMouseEnter={handleFocusIndex}
                            onFocus={handleFocusIndex}
                            onClick={handlePick}
                            className={sharedClass}
                          >
                            {rowBody}
                          </motion.button>
                        );
                      })}
                    </div>
                  ))
                )}
                {!query.trim() && !showAllRoutes ? (
                  <div className="px-2 pt-1 pb-0.5">
                    <button
                      type="button"
                      onClick={() => setShowAllRoutes(true)}
                      className="ea-focus-outline w-full rounded-[var(--radius-control)] border border-dashed border-[var(--ea-border)] py-2 text-xs font-medium text-[var(--ea-ink-muted)] hover:border-[var(--ea-border-strong)] hover:text-[var(--ea-ink)] transition-colors cursor-pointer"
                    >
                      Show all {NAV_COMMANDS.length} routes
                    </button>
                  </div>
                ) : null}
                </div>
              </RubberBandScroll>
            </LayoutGroup>

            {/* Footer keyboard hints */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]/45 px-4 py-2 text-[11px] text-[var(--ea-ink-muted)]">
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
