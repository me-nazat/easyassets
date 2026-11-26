"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { motion, useReducedMotion } from "framer-motion";
import {
  AdjustmentsHorizontalIcon,
  ArrowLeftOnRectangleIcon,
  BanknotesIcon,
  Bars3Icon,
  BellIcon,
  BriefcaseIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChartPieIcon,
  ChatBubbleLeftRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CreditCardIcon,
  DocumentTextIcon,
  EyeIcon,
  EyeSlashIcon,
  FireIcon,
  GlobeAltIcon,
  HomeIcon,
  BuildingLibraryIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  PlusIcon,
  PresentationChartLineIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Squares2X2Icon,
  SunIcon,
  TrophyIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { QuickAddModal } from "./QuickAddModal";

interface NavGroup {
  groupKey: string;
  items: Array<{ href: string; labelKey: string; icon: typeof HomeIcon }>;
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    groupKey: "nav.core",
    items: [
      { href: "/dashboard", labelKey: "nav.dashboard", icon: Squares2X2Icon },
      { href: "/overview", labelKey: "nav.overview", icon: PresentationChartLineIcon },
      { href: "/my-month", labelKey: "nav.myMonth", icon: CalendarDaysIcon },
      { href: "/transactions", labelKey: "nav.transactions", icon: CreditCardIcon },
      { href: "/budget", labelKey: "nav.budget", icon: ChartPieIcon },
      { href: "/chat", labelKey: "nav.chat", icon: ChatBubbleLeftRightIcon },
      { href: "/bank-import", labelKey: "nav.bankImport", icon: DocumentTextIcon },
    ],
  },
  {
    groupKey: "nav.analytics",
    items: [
      { href: "/analytics", labelKey: "nav.analyticsPage", icon: ChartBarIcon },
      { href: "/reports", labelKey: "nav.reports", icon: ReceiptPercentIcon },
      { href: "/benchmarks", labelKey: "nav.benchmarks", icon: ScaleIcon },
    ],
  },
  {
    groupKey: "nav.wealth",
    items: [
      { href: "/accounts", labelKey: "nav.accounts", icon: BanknotesIcon },
      { href: "/networth", labelKey: "nav.networth", icon: BuildingLibraryIcon },
      { href: "/goals", labelKey: "nav.goals", icon: SparklesIcon },
      { href: "/wealth-goals", labelKey: "nav.wealthGoals", icon: TrophyIcon },
      { href: "/investments", labelKey: "nav.investments", icon: BriefcaseIcon },
      { href: "/debts", labelKey: "nav.debts", icon: CalculatorIcon },
      { href: "/forecast", labelKey: "nav.forecast", icon: PresentationChartLineIcon },
      { href: "/fire", labelKey: "nav.fire", icon: FireIcon },
    ],
  },
  {
    groupKey: "nav.collaboration",
    items: [
      { href: "/household", labelKey: "nav.household", icon: HomeIcon },
      { href: "/bill-split", labelKey: "nav.billSplit", icon: UsersIcon },
      { href: "/tours", labelKey: "nav.tours", icon: GlobeAltIcon },
    ],
  },
  {
    groupKey: "nav.automation",
    items: [
      { href: "/recurring-subscriptions", labelKey: "nav.recurring", icon: ClockIcon },
      { href: "/automation-rules", labelKey: "nav.automationRules", icon: AdjustmentsHorizontalIcon },
      { href: "/tax-center", labelKey: "nav.taxCenter", icon: ReceiptPercentIcon },
      { href: "/documents", labelKey: "nav.documents", icon: DocumentTextIcon },
      { href: "/achievements", labelKey: "nav.achievements", icon: TrophyIcon },
      { href: "/history", labelKey: "nav.history", icon: ClockIcon },
    ],
  },
  {
    groupKey: "nav.system",
    items: [
      { href: "/notifications", labelKey: "nav.notifications", icon: BellIcon },
      { href: "/settings", labelKey: "nav.settings", icon: ShieldCheckIcon },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: Squares2X2Icon },
  { href: "/transactions", label: "Ledger", icon: CreditCardIcon },
  { href: "/my-month", label: "Month", icon: CalendarDaysIcon },
  { href: "/chat", label: "Coach", icon: ChatBubbleLeftRightIcon },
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
          "hidden lg:flex flex-col shrink-0 border-r border-[var(--ea-border)] bg-[var(--ea-surface)] transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-[260px]"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--ea-border)]">
          <Link href="/dashboard" aria-label="EasyAssets Dashboard">
            <EasyAssetsLogo showWordmark={!collapsed} size={32} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] cursor-pointer"
          >
            {collapsed ? (
              <ChevronRightIcon className="h-4 w-4" />
            ) : (
              <ChevronLeftIcon className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.groupKey} className="space-y-1">
              {!collapsed ? (
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                  {t(group.groupKey)}
                </p>
              ) : null}
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? t(item.labelKey) : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                      active
                        ? "text-white"
                        : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId={reduced ? undefined : "ea-sidebar-active"}
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                      />
                    ) : null}
                    <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? (
                      <span className="relative z-10 truncate">{t(item.labelKey)}</span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--ea-border)] p-3 space-y-2">
          {!collapsed && user ? (
            <div className="px-2 py-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-[var(--ea-ink)]">{user.name}</p>
                <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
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
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 cursor-pointer"
            >
              <ArrowLeftOnRectangleIcon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{t("common.signOut")}</span> : null}
            </button>
          ) : (
            <Link
              href="/login"
              className="flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
            >
              {collapsed ? "In" : "Sign in"}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-16 ea-glass border-b border-[var(--ea-border)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/dashboard" className="lg:hidden" aria-label="EasyAssets">
              <EasyAssetsLogo showWordmark={false} size={30} />
            </Link>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 h-10 text-xs text-[var(--ea-ink-muted)] hover:border-primary/40 hover:text-[var(--ea-ink)] cursor-pointer min-w-[160px] sm:min-w-[260px]"
            >
              <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
              <span className="truncate flex-1 text-left">Search or jump...</span>
              <kbd className="hidden sm:inline-block rounded bg-[var(--ea-surface-2)] px-1.5 py-0.5 text-[10px] font-semibold">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setQuickAddOpen(true)}
              leftIcon={<PlusIcon className="h-4 w-4" />}
              className="hidden sm:inline-flex"
            >
              Log Entry
            </Button>

            <select
              aria-label="Base currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-10 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none focus:border-primary cursor-pointer"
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
              className="hidden sm:inline-flex h-10 items-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
            >
              {locale === "en" ? "EN" : "বাং"}
            </button>

            <button
              type="button"
              onClick={() => setPrivacyMode(!privacyMode)}
              aria-label={privacyMode ? "Reveal amounts" : "Hide amounts"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
            >
              {privacyMode ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
            </button>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
            >
              <BellIcon className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-rose px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
            >
              {theme === "dark" ? (
                <SunIcon className="h-4 w-4 text-accent-amber" />
              ) : (
                <MoonIcon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Page Main Content */}
        <main
          id="main-content"
          className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 pb-24 lg:pb-8"
        >
          <PwaInstallPrompt />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 ea-glass border-t border-[var(--ea-border)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {MOBILE_TABS.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 min-h-[44px] text-[10px] font-semibold",
                active ? "text-primary" : "text-[var(--ea-ink-muted)]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 min-h-[44px] text-[10px] font-semibold text-[var(--ea-ink-muted)] cursor-pointer"
        >
          <Bars3Icon className="h-5 w-5" />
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
            <Button size="sm" onClick={() => { setMobileMenuOpen(false); setQuickAddOpen(true); }}>
              <PlusIcon className="h-4 w-4" />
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
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                {t(group.groupKey)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border border-[var(--ea-border)] px-3 py-2.5 text-xs font-medium min-h-[44px]",
                        pathname === item.href
                          ? "bg-primary text-white border-primary"
                          : "bg-[var(--ea-surface)] text-[var(--ea-ink)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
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
