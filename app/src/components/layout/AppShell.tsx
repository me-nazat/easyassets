"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { MaterialIcon } from "@/components/ui/Icon";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { QuickAddModal } from "./QuickAddModal";

interface NavGroup {
  groupKey: string;
  items: Array<{ href: string; labelKey: string; icon: string }>;
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    groupKey: "nav.core",
    items: [
      { href: "/dashboard", labelKey: "nav.dashboard", icon: "grid_view" },
      { href: "/overview", labelKey: "nav.overview", icon: "monitoring" },
      { href: "/my-month", labelKey: "nav.myMonth", icon: "calendar_month" },
      { href: "/transactions", labelKey: "nav.transactions", icon: "receipt_long" },
      { href: "/budget", labelKey: "nav.budget", icon: "pie_chart" },
      { href: "/chat", labelKey: "nav.chat", icon: "chat" },
      { href: "/bank-import", labelKey: "nav.bankImport", icon: "upload_file" },
    ],
  },
  {
    groupKey: "nav.analytics",
    items: [
      { href: "/analytics", labelKey: "nav.analyticsPage", icon: "bar_chart" },
      { href: "/reports", labelKey: "nav.reports", icon: "summarize" },
      { href: "/benchmarks", labelKey: "nav.benchmarks", icon: "balance" },
    ],
  },
  {
    groupKey: "nav.wealth",
    items: [
      { href: "/accounts", labelKey: "nav.accounts", icon: "account_balance_wallet" },
      { href: "/networth", labelKey: "nav.networth", icon: "account_balance" },
      { href: "/goals", labelKey: "nav.goals", icon: "flag" },
      { href: "/wealth-goals", labelKey: "nav.wealthGoals", icon: "workspace_premium" },
      { href: "/investments", labelKey: "nav.investments", icon: "work" },
      { href: "/debts", labelKey: "nav.debts", icon: "calculate" },
      { href: "/forecast", labelKey: "nav.forecast", icon: "trending_up" },
      { href: "/fire", labelKey: "nav.fire", icon: "local_fire_department" },
    ],
  },
  {
    groupKey: "nav.collaboration",
    items: [
      { href: "/household", labelKey: "nav.household", icon: "home" },
      { href: "/bill-split", labelKey: "nav.billSplit", icon: "group" },
      { href: "/tours", labelKey: "nav.tours", icon: "luggage" },
    ],
  },
  {
    groupKey: "nav.automation",
    items: [
      { href: "/recurring-subscriptions", labelKey: "nav.recurring", icon: "autorenew" },
      { href: "/automation-rules", labelKey: "nav.automationRules", icon: "tune" },
      { href: "/tax-center", labelKey: "nav.taxCenter", icon: "percent" },
      { href: "/documents", labelKey: "nav.documents", icon: "folder" },
      { href: "/achievements", labelKey: "nav.achievements", icon: "emoji_events" },
      { href: "/history", labelKey: "nav.history", icon: "history" },
    ],
  },
  {
    groupKey: "nav.system",
    items: [
      { href: "/notifications", labelKey: "nav.notifications", icon: "notifications" },
      { href: "/settings", labelKey: "nav.settings", icon: "verified_user" },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: "grid_view" },
  { href: "/transactions", label: "Ledger", icon: "receipt_long" },
  { href: "/my-month", label: "Month", icon: "calendar_month" },
  { href: "/chat", label: "Coach", icon: "chat" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const {
    user,
    theme,
    toggleTheme,
    currency,
    setCurrency,
    locale,
    setLocale,
    privacyMode,
    setPrivacyMode,
    signOut,
    t,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: notifData } = useSWR<{ unreadCount: number }>(
    user ? "/api/notifications" : null
  );
  const { data: achData } = useSWR<{ tier: "Bronze" | "Silver" | "Gold" | "Platinum" }>(
    user ? "/api/achievements" : null
  );
  const unreadCount = notifData?.unreadCount ?? 0;
  const userTier = achData?.tier ?? "Bronze";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSignOut() {
    await signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-dvh flex bg-[var(--ea-bg)] text-[var(--ea-ink)]">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--ea-divider)] bg-[var(--ea-surface)] transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-[260px]"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--ea-divider)]">
          <Link
            href="/dashboard"
            aria-label="EasyAssets Dashboard"
            className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
          >
            <EasyAssetsLogo showWordmark={!collapsed} size={32} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
          >
            <MaterialIcon name={collapsed ? "chevron_right" : "chevron_left"} size={20} />
          </button>
        </div>

        <LayoutGroup id="ea-sidebar-nav">
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.groupKey} className="space-y-1">
                {!collapsed ? (
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                    {t(group.groupKey)}
                  </p>
                ) : null}
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? t(item.labelKey) : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-xs font-medium transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                        active
                          ? "text-[var(--ea-ink)] font-semibold"
                          : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId={reduced ? undefined : "ea-sidebar-active"}
                          transition={MOTION.springs.snappy}
                          className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--ea-surface-2)] border border-[var(--ea-border-strong)] shadow-[var(--ea-elev-3)]"
                        />
                      ) : null}
                      <MaterialIcon
                        name={item.icon}
                        size={20}
                        className={cn(
                          "relative z-10 transition-transform duration-150 group-hover:translate-x-0.5",
                          active ? "text-[var(--ea-primary-text)]" : "text-current"
                        )}
                      />
                      {!collapsed ? (
                        <span className="relative z-10 truncate">{t(item.labelKey)}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </LayoutGroup>

        <div className="border-t border-[var(--ea-divider)] p-3 space-y-2">
          {!collapsed && user ? (
            <div className="px-2 py-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-[var(--ea-ink)]">{user.name}</p>
                <span className="shrink-0 rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--ea-primary-text)]">
                  {userTier}
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--ea-ink-muted)]">{user.email}</p>
            </div>
          ) : null}
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-xs font-medium text-[var(--ea-rose-text)] hover:bg-accent-rose/10 active:scale-[0.98] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
            >
              <MaterialIcon name="logout" size={20} />
              {!collapsed ? <span>{t("common.signOut")}</span> : null}
            </button>
          ) : (
            <Link
              href="/login"
              className="flex w-full h-10 items-center justify-center rounded-[var(--radius-control)] bg-primary px-3 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
            >
              {collapsed ? "In" : "Sign in"}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky L3 Glass Top Bar */}
        <header className="sticky top-0 z-30 h-16 ea-glass border-b border-[var(--ea-divider)] px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Link href="/dashboard" className="lg:hidden shrink-0" aria-label="EasyAssets">
              <EasyAssetsLogo showWordmark={false} size={30} />
            </Link>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex min-w-0 flex-1 sm:flex-none items-center gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 sm:px-3 h-10 text-xs text-[var(--ea-ink-muted)] hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] active:scale-[0.98] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer sm:min-w-[260px] max-w-[220px] sm:max-w-none"
            >
              <MaterialIcon name="search" size={20} />
              <span className="truncate flex-1 text-left">Search or jump...</span>
              <kbd className="hidden sm:inline-block rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.5 text-[10px] font-semibold">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => setQuickAddOpen(true)}
              leftIcon={<MaterialIcon name="add" size={20} />}
              className="hidden sm:inline-flex"
            >
              Log Entry
            </Button>

            <select
              aria-label="Base currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_CATALOG[code].symbol} {code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "bn" : "en")}
              aria-label="Switch language"
              className="hidden sm:inline-flex h-10 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
            >
              {locale === "en" ? "EN" : "বাং"}
            </button>

            <button
              type="button"
              onClick={() => setPrivacyMode(!privacyMode)}
              aria-label={privacyMode ? "Reveal amounts" : "Hide amounts"}
              className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
            >
              <MaterialIcon name={privacyMode ? "visibility_off" : "visibility"} size={20} />
            </button>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors"
            >
              <MaterialIcon name="notifications" size={20} />
              {unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[var(--radius-pill)] bg-accent-rose px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label="Toggle color theme"
              className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
            >
              <MaterialIcon
                name={theme === "dark" ? "light_mode" : "dark_mode"}
                size={20}
                className={theme === "dark" ? "text-[var(--ea-amber-text)]" : ""}
              />
            </button>
          </div>
        </header>

        {/* Page Main Content */}
        <main
          id="main-content"
          className="flex-1 min-w-0 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-24 lg:pb-10"
        >
          <PwaInstallPrompt />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 ea-glass border-t border-[var(--ea-divider)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {MOBILE_TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] py-1.5 min-h-11 text-[10px] font-semibold transition-colors",
                "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                active ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
              )}
            >
              <MaterialIcon name={tab.icon} size={20} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] py-1.5 min-h-11 text-[10px] font-semibold text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
        >
          <MaterialIcon name="menu" size={20} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-Up Menu */}
      <BottomSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="EasyAssets Modules"
        subtitle="Jump to any financial workspace"
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <Button
              size="sm"
              leftIcon={<MaterialIcon name="add" size={20} />}
              onClick={() => {
                setMobileMenuOpen(false);
                setQuickAddOpen(true);
              }}
            >
              Quick Log Entry
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setLocale(locale === "en" ? "bn" : "en")}
            >
              {locale === "en" ? "Switch to বাংলা" : "Switch to English"}
            </Button>
          </div>
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.groupKey} className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                {t(group.groupKey)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 rounded-[var(--radius-control)] border px-3 py-2.5 text-xs font-medium min-h-11 transition-colors",
                        active
                          ? "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] border-primary/40 font-semibold"
                          : "bg-[var(--ea-surface)] text-[var(--ea-ink)] border-[var(--ea-border)] hover:bg-[var(--ea-surface-hover)]"
                      )}
                    >
                      <MaterialIcon
                        name={item.icon}
                        size={20}
                        className={active ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink-muted)]"}
                      />
                      <span className="truncate">{t(item.labelKey)}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </BottomSheet>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
