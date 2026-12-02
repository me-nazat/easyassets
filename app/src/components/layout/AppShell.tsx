"use client";

import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode, type RefObject, type SVGProps } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  ArrowRightStartOnRectangleIcon,
  ArrowsRightLeftIcon,
  ArrowTrendingUpIcon,
  ArrowUpTrayIcon,
  BeakerIcon,
  BellIcon,
  BriefcaseIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarSquareIcon,
  ChartPieIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  Cog6ToothIcon,
  DocumentChartBarIcon,
  EyeIcon,
  EyeSlashIcon,
  FireIcon,
  FlagIcon,
  FolderOpenIcon,
  GlobeAltIcon,
  HomeModernIcon,
  MagnifyingGlassIcon,
  Bars3Icon,
  MoonIcon,
  PlusIcon,
  PresentationChartLineIcon,
  ReceiptPercentIcon,
  ScaleIcon,
  SparklesIcon,
  Squares2X2Icon,
  SunIcon,
  TrophyIcon,
  UserGroupIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import { useAppCore, useTheme } from "@/contexts/AppContext";
import { CURRENCY_CATALOG, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { INSTANT_TRANSITION, MOTION, popoverOriginVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  ICON_BUTTON_TAP,
  ICON_GLYPH_HOVER,
  ICON_GLYPH_REST,
  NAV_ICON_HOVER,
  PRESSABLE_TARGET,
  PRIMARY_BUTTON_TAP,
  SOFT_BUTTON_HOVER,
} from "@/components/ui/motion-primitives";
import { Tooltip } from "@/components/ui/Tooltip";
import { RubberBandScroll } from "@/components/ui/motion-primitives";
import { SmoothScroll } from "@/components/ui/SmoothScroll";

const BottomSheet = lazy(() =>
  import("@/components/ui/BottomSheet").then((m) => ({ default: m.BottomSheet }))
);
const PwaInstallPrompt = lazy(() =>
  import("./PwaInstallPrompt").then((m) => ({ default: m.PwaInstallPrompt }))
);

const CommandPalette = lazy(() =>
  import("@/components/ui/CommandPalette").then((m) => ({ default: m.CommandPalette }))
);
const QuickAddModal = lazy(() =>
  import("./QuickAddModal").then((m) => ({ default: m.QuickAddModal }))
);
const ScrollHUD = lazy(() =>
  import("@/components/dev/ScrollHUD").then((m) => ({ default: m.ScrollHUD }))
);

type HeroOutlineIcon = ComponentType<SVGProps<SVGSVGElement>>;

export interface SidebarItem {
  href: string;
  labelKey: string;
  iconName: string;
  Icon: HeroOutlineIcon;
}

export interface NavGroup {
  groupKey: string;
  collapsible?: boolean;
  items: SidebarItem[];
}

/**
 * Consolidated 27-route Navigation Architecture:
 * - Zero duplicate icons across every destination (@heroicons/react/24/outline, 1.5px stroke)
 * - COMMAND strictly limited to 4 primary workflows
 * - Rare setup/compliance utilities nested under collapsible "More Tools"
 */
export const SIDEBAR_GROUPS: NavGroup[] = [
  {
    groupKey: "nav.core",
    items: [
      { href: "/dashboard", labelKey: "nav.dashboard", iconName: "Squares2X2Icon", Icon: Squares2X2Icon },
      { href: "/transactions", labelKey: "nav.transactions", iconName: "ArrowsRightLeftIcon", Icon: ArrowsRightLeftIcon },
      { href: "/my-month", labelKey: "nav.myMonth", iconName: "CalendarDaysIcon", Icon: CalendarDaysIcon },
      { href: "/chat", labelKey: "nav.chat", iconName: "SparklesIcon", Icon: SparklesIcon },
    ],
  },
  {
    groupKey: "nav.analytics",
    items: [
      { href: "/overview", labelKey: "nav.overview", iconName: "PresentationChartLineIcon", Icon: PresentationChartLineIcon },
      { href: "/analytics", labelKey: "nav.analyticsPage", iconName: "ChartBarSquareIcon", Icon: ChartBarSquareIcon },
      { href: "/reports", labelKey: "nav.reports", iconName: "DocumentChartBarIcon", Icon: DocumentChartBarIcon },
      { href: "/forecast", labelKey: "nav.forecast", iconName: "ArrowTrendingUpIcon", Icon: ArrowTrendingUpIcon },
      { href: "/fire", labelKey: "nav.fire", iconName: "FireIcon", Icon: FireIcon },
      { href: "/budget", labelKey: "nav.budget", iconName: "ChartPieIcon", Icon: ChartPieIcon },
    ],
  },
  {
    groupKey: "nav.wealth",
    collapsible: true,
    items: [
      { href: "/accounts", labelKey: "nav.accounts", iconName: "WalletIcon", Icon: WalletIcon },
      { href: "/networth", labelKey: "nav.networth", iconName: "ScaleIcon", Icon: ScaleIcon },
      { href: "/goals", labelKey: "nav.goals", iconName: "FlagIcon", Icon: FlagIcon },
      { href: "/investments", labelKey: "nav.investments", iconName: "BriefcaseIcon", Icon: BriefcaseIcon },
      { href: "/debts", labelKey: "nav.debts", iconName: "CalculatorIcon", Icon: CalculatorIcon },
      { href: "/recurring-subscriptions", labelKey: "nav.recurring", iconName: "ArrowPathIcon", Icon: ArrowPathIcon },
    ],
  },
  {
    groupKey: "nav.collaboration",
    collapsible: true,
    items: [
      { href: "/household", labelKey: "nav.household", iconName: "HomeModernIcon", Icon: HomeModernIcon },
      { href: "/bill-split", labelKey: "nav.billSplit", iconName: "UserGroupIcon", Icon: UserGroupIcon },
      { href: "/tours", labelKey: "nav.tours", iconName: "GlobeAltIcon", Icon: GlobeAltIcon },
      { href: "/documents", labelKey: "nav.documents", iconName: "FolderOpenIcon", Icon: FolderOpenIcon },
      { href: "/achievements", labelKey: "nav.achievements", iconName: "TrophyIcon", Icon: TrophyIcon },
      { href: "/history", labelKey: "nav.history", iconName: "ClockIcon", Icon: ClockIcon },
    ],
  },
  {
    groupKey: "nav.moreTools",
    collapsible: true,
    items: [
      { href: "/bank-import", labelKey: "nav.bankImport", iconName: "ArrowUpTrayIcon", Icon: ArrowUpTrayIcon },
      { href: "/automation-rules", labelKey: "nav.automationRules", iconName: "AdjustmentsHorizontalIcon", Icon: AdjustmentsHorizontalIcon },
      { href: "/tax-center", labelKey: "nav.taxCenter", iconName: "ReceiptPercentIcon", Icon: ReceiptPercentIcon },
      { href: "/motion-lab", labelKey: "nav.motionLab", iconName: "BeakerIcon", Icon: BeakerIcon },
    ],
  },
  {
    groupKey: "nav.system",
    items: [
      { href: "/notifications", labelKey: "nav.notifications", iconName: "BellIcon", Icon: BellIcon },
      { href: "/settings", labelKey: "nav.settings", iconName: "Cog6ToothIcon", Icon: Cog6ToothIcon },
    ],
  },
];

const MOBILE_TABS = [
  { href: "/dashboard", labelKey: "nav.mobileHome", Icon: Squares2X2Icon },
  { href: "/transactions", labelKey: "nav.mobileLedger", Icon: ArrowsRightLeftIcon },
  { href: "/my-month", labelKey: "nav.mobileMonth", Icon: CalendarDaysIcon },
  { href: "/chat", labelKey: "nav.mobileCoach", Icon: SparklesIcon },
];

/**
 * Resolves at most one canonical sidebar href for the current pathname
 * (exact match first, then longest prefix match) so two items can never glow simultaneously.
 */
export function resolveActiveSidebarHref(
  pathname: string,
  groups: ReadonlyArray<NavGroup> = SIDEBAR_GROUPS
): string | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  for (const group of groups) {
    for (const item of group.items) {
      if (normalized === item.href) return item.href;
    }
  }
  let bestHref: string | null = null;
  let bestLen = -1;
  for (const group of groups) {
    for (const item of group.items) {
      if (
        item.href !== "/dashboard" &&
        normalized.startsWith(`${item.href}/`) &&
        item.href.length > bestLen
      ) {
        bestHref = item.href;
        bestLen = item.href.length;
      }
    }
  }
  return bestHref;
}

function getActivePageLabel(pathname: string, t: (k: string) => string): string {
  const activeHref = resolveActiveSidebarHref(pathname);
  if (activeHref) {
    for (const group of SIDEBAR_GROUPS) {
      const hit = group.items.find((i) => i.href === activeHref);
      if (hit) return t(hit.labelKey);
    }
  }
  return t("nav.dashboard");
}

function ShellIconGlyphButton({
  enabled,
  onClick,
  ariaLabel,
  ariaExpanded,
  className,
  children,
  badge,
  dataThemeTrigger,
}: {
  enabled: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
  ariaExpanded?: boolean;
  className?: string;
  children: ReactNode;
  badge?: ReactNode;
  dataThemeTrigger?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      data-theme-toggle-trigger={dataThemeTrigger ? "true" : undefined}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileTap={enabled ? ICON_BUTTON_TAP : undefined}
      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
      className={cn(
        "ea-focus-outline flex items-center justify-center transition-colors duration-[var(--duration-hover)] cursor-pointer",
        !(className && /\b(?:fixed|absolute|sticky)\b/.test(className)) && "relative",
        className
      )}
    >
      <motion.span
        animate={enabled && hovered ? ICON_GLYPH_HOVER : ICON_GLYPH_REST}
        transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
        className="inline-flex items-center justify-center"
      >
        {children}
      </motion.span>
      {badge}
    </motion.button>
  );
}

function HeaderThemeToggleButton({ enabled }: { enabled: boolean }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <Tooltip content="Toggle color theme" side="bottom">
      <ShellIconGlyphButton
        enabled={enabled}
        dataThemeTrigger
        onClick={(e) => toggleTheme(e)}
        ariaLabel="Toggle color theme"
        className="ea-hit-expand hidden sm:flex h-8 w-8 text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] rounded-[var(--ea-radius-sm)] overflow-visible"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {theme === "dark" ? (
            <motion.span
              key="sun"
              initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72, x: -4, y: 5 } : false}
              animate={{ opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 }}
              exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72, x: 4, y: 5 } : undefined}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className="inline-flex items-center justify-center"
            >
              <SunIcon className="h-4 w-4 text-[var(--ea-amber-text)]" strokeWidth={1.5} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72, x: -4, y: 5 } : false}
              animate={{ opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 }}
              exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72, x: 4, y: 5 } : undefined}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className="inline-flex items-center justify-center"
            >
              <MoonIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </ShellIconGlyphButton>
    </Tooltip>
  );
}

function AvatarThemeToggleButton({
  enabled,
  label,
  darkLabel,
  lightLabel,
}: {
  enabled: boolean;
  label: string;
  darkLabel: string;
  lightLabel: string;
}) {
  const { theme, toggleTheme } = useTheme();
  return (
    <motion.button
      type="button"
      whileTap={enabled ? PRESSABLE_TARGET : undefined}
      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
      onClick={(e) => toggleTheme(e)}
      className="ea-focus-outline flex w-full items-center justify-between rounded-[var(--radius-control)] px-2.5 py-2 text-xs font-medium text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] transition-colors duration-[var(--duration-hover)] cursor-pointer"
    >
      <span>{label}</span>
      <span className="font-semibold text-[var(--ea-ink-secondary)]">
        {theme === "dark" ? darkLabel : lightLabel}
      </span>
    </motion.button>
  );
}

function ScrolledPageTitle({
  mainRef,
  pathname,
  pageTitle,
}: {
  mainRef: RefObject<HTMLElement | null>;
  pathname: string;
  pageTitle: string;
}) {
  const [headerScrolledOut, setHeaderScrolledOut] = useState(false);

  useEffect(() => {
    const mainEl = mainRef.current;
    if (!mainEl) return;

    let io: IntersectionObserver | null = null;
    const attach = () => {
      const h1 = mainEl.querySelector("h1");
      if (!h1) {
        setHeaderScrolledOut(false);
        return;
      }
      io?.disconnect();
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setHeaderScrolledOut(!entry.isIntersecting && entry.boundingClientRect.top < 72);
        },
        { rootMargin: "-64px 0px 0px 0px", threshold: 0 }
      );
      io.observe(h1);
    };

    const rafId = window.requestAnimationFrame(attach);
    return () => {
      window.cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [mainRef, pathname]);

  return (
    <span
      aria-hidden={!headerScrolledOut}
      className={cn(
        "truncate font-heading text-sm font-semibold text-[var(--ea-ink)] transition-opacity duration-[var(--duration-hover)]",
        headerScrolledOut ? "opacity-100" : "opacity-0 pointer-events-none select-none"
      )}
    >
      {pageTitle}
    </span>
  );
}

function AppOverlayControllers() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  useEffect(() => {
    const onOpenCmd = () => setCmdOpen((prev) => !prev);
    const onShowCmd = () => setCmdOpen(true);
    const onOpenQuickAdd = () => setQuickAddOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("ea:cmd-toggle", onOpenCmd);
    window.addEventListener("ea:cmd-open", onShowCmd);
    window.addEventListener("ea:quick-add-open", onOpenQuickAdd);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("ea:cmd-toggle", onOpenCmd);
      window.removeEventListener("ea:cmd-open", onShowCmd);
      window.removeEventListener("ea:quick-add-open", onOpenQuickAdd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <Suspense fallback={null}>
      {cmdOpen ? (
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onQuickAdd={() => setQuickAddOpen(true)}
        />
      ) : null}
      {quickAddOpen ? (
        <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      ) : null}
    </Suspense>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { enabled, variants } = useMotionSafe();
  const {
    user,
    currency,
    setCurrency,
    locale,
    setLocale,
    privacyMode,
    setPrivacyMode,
    signOut,
    t,
  } = useAppCore();

  const moreToolsActive =
    pathname.startsWith("/bank-import") ||
    pathname.startsWith("/automation-rules") ||
    pathname.startsWith("/tax-center");

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileArcOpen, setMobileArcOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [hoveredTip, setHoveredTip] = useState<{ label: string; top: number } | null>(null);
  const [hoveredSidebarHref, setHoveredSidebarHref] = useState<string | null>(null);
  const [hoveredMobileKey, setHoveredMobileKey] = useState<string | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);
  const avatarWrapRef = useRef<HTMLDivElement>(null);
  const scrollBarRef = useRef<HTMLDivElement>(null);
  const [pwaMounted, setPwaMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setPwaMounted(true), 1200);
    let raf = 0;
    const syncBar = () => {
      raf = 0;
      const bar = scrollBarRef.current;
      if (!bar) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(syncBar);
    };
    syncBar();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const { data: notifData } = useSWR<{
    unreadCount: number;
    notifications?: Array<{ id: number; title: string; message?: string; read?: boolean }>;
  }>(user ? "/api/notifications" : null);
  const { data: achData } = useSWR<{ tier: "Bronze" | "Silver" | "Gold" | "Platinum" }>(
    user ? "/api/achievements" : null
  );
  const unreadCount = notifData?.unreadCount ?? 0;
  const recentNotifs = (notifData?.notifications ?? []).slice(0, 4);
  const userTier = achData?.tier ?? "Bronze";
  const pageTitle = getActivePageLabel(pathname, t);
  const activeNavHref = resolveActiveSidebarHref(pathname);
  const activeGroupKey =
    SIDEBAR_GROUPS.find((g) => g.items.some((it) => it.href === activeNavHref))?.groupKey ??
    (moreToolsActive ? "nav.moreTools" : "nav.core");
  const [manualGroup, setManualGroup] = useState<{ routeGroup: string; groupKey: string } | null>(null);
  const [groupSwitcherState, setGroupSwitcherState] = useState<{ routeGroup: string; open: boolean }>({
    routeGroup: activeGroupKey,
    open: false,
  });
  const expandedGroupKey =
    manualGroup && manualGroup.routeGroup === activeGroupKey ? manualGroup.groupKey : activeGroupKey;
  const groupSwitcherOpen = groupSwitcherState.routeGroup === activeGroupKey && groupSwitcherState.open;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setAvatarOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifWrapRef.current && !notifWrapRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (avatarWrapRef.current && !avatarWrapRef.current.contains(target)) {
        setAvatarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  async function handleSignOut() {
    setAvatarOpen(false);
    await signOut();
    router.push("/login");
  }

  const showScrollHud = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("popstate", onStoreChange);
      return () => window.removeEventListener("popstate", onStoreChange);
    },
    () => typeof window !== "undefined" && window.location.search.includes("scrollhud=1"),
    () => false
  );

  return (
    <SmoothScroll strategy="native" enabled={enabled}>
      <div className="min-h-dvh lg:flex bg-[var(--ea-bg)] text-[var(--ea-ink)]">
        {/* Desktop Left Sidebar (sticky viewport-pinned so internal nav scrolls cleanly) */}
        <aside
          aria-label="Primary navigation"
          className={cn(
            "hidden lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-hidden lg:flex flex-col shrink-0 border-r border-[var(--ea-divider)] bg-[var(--ea-surface)] shadow-[var(--ea-elev-1)]",
            collapsed ? "w-[72px]" : "w-[260px]"
          )}
        >
          <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--ea-divider)] bg-[linear-gradient(180deg,var(--ea-gold-soft)_0%,transparent_100%)]">
            <Link
              href="/dashboard"
              aria-label="EasyAssets Dashboard"
              className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
            >
              <EasyAssetsLogo showWordmark={!collapsed} size={30} />
            </Link>
            <Tooltip content={collapsed ? "Expand sidebar" : "Collapse sidebar"} side="bottom">
              <ShellIconGlyphButton
                enabled={enabled}
                onClick={() => {
                  setCollapsed((c) => !c);
                  setHoveredTip(null);
                }}
                ariaLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="h-8 w-8 rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
              >
                {collapsed ? (
                  <ChevronRightIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
              </ShellIconGlyphButton>
            </Tooltip>
          </div>

          {/* Tooltip Overlay for Collapsed 72px Rail */}
          <AnimatePresence>
            {collapsed && hoveredTip ? (
              <motion.div
                key={hoveredTip.label}
                role="tooltip"
                initial={enabled ? { opacity: 0, x: -4, scale: 0.96 } : false}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={enabled ? { opacity: 0, x: -3, scale: 0.96 } : { opacity: 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                style={{ top: hoveredTip.top }}
                className="pointer-events-none fixed left-[80px] z-50 -translate-y-1/2 whitespace-nowrap rounded-[var(--ea-radius-sm)] ea-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-[var(--ea-ink)]"
              >
                {hoveredTip.label}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <LayoutGroup id="ea-sidebar-nav">
            <nav
              data-lenis-prevent
              className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-3"
              data-hicks-max-choices="9"
            >
              {!collapsed ? (
                <div className="space-y-1.5 pb-2 border-b border-[var(--ea-divider)]">
                  <button
                    type="button"
                    aria-expanded={groupSwitcherOpen}
                    aria-label="Switch navigation group"
                    onClick={() =>
                      setGroupSwitcherState((prev) => ({
                        routeGroup: activeGroupKey,
                        open: prev.routeGroup === activeGroupKey ? !prev.open : true,
                      }))
                    }
                    className="ea-focus-outline ea-hit-expand flex w-full items-center justify-between rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-3 py-2 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer transition-colors duration-[var(--duration-hover)]"
                  >
                    <span className="truncate">
                      {t(SIDEBAR_GROUPS.find((g) => g.groupKey === expandedGroupKey)?.groupKey ?? "nav.core")}
                    </span>
                    <motion.span
                      animate={{ rotate: groupSwitcherOpen ? 180 : 0 }}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="inline-flex text-[var(--ea-ink-muted)]"
                    >
                      <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    </motion.span>
                  </button>

                  <AnimatePresence>
                    {groupSwitcherOpen ? (
                      <motion.div
                        role="listbox"
                        aria-label="Sidebar sections"
                        variants={variants(popoverOriginVariants)}
                        initial={enabled ? "hidden" : false}
                        animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                        exit={enabled ? "exit" : undefined}
                        style={{ transformOrigin: "top center" }}
                        className="rounded-[var(--radius-control)] border border-[var(--ea-gold-border)] bg-[var(--ea-surface)] p-1 space-y-0.5 shadow-[var(--ea-elev-2)]"
                      >
                        {SIDEBAR_GROUPS.map((grp) => {
                          const isSel = grp.groupKey === expandedGroupKey;
                          return (
                            <button
                              key={grp.groupKey}
                              type="button"
                              role="option"
                              aria-selected={isSel}
                              onClick={() => {
                                setManualGroup({ routeGroup: activeGroupKey, groupKey: grp.groupKey });
                                setGroupSwitcherState({ routeGroup: activeGroupKey, open: false });
                              }}
                              className={cn(
                                "ea-focus-outline flex w-full items-center justify-between rounded-[var(--ea-radius-sm)] px-2.5 py-1.5 text-left text-xs font-medium cursor-pointer transition-colors duration-[var(--duration-hover)]",
                                isSel
                                  ? "bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)] font-semibold"
                                  : "text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)]"
                              )}
                            >
                              <span>{t(grp.groupKey)}</span>
                              <span className="text-[10px] tabular-nums text-[var(--ea-ink-muted)]">
                                {grp.items.length}
                              </span>
                            </button>
                          );
                        })}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ) : null}

              {SIDEBAR_GROUPS.filter((group) => collapsed || group.groupKey === expandedGroupKey).map((group) => {
                return (
                  <div key={group.groupKey} className="space-y-1">
                    {collapsed ? (
                      <div className="mx-3 my-2 h-px bg-[var(--ea-divider)]" aria-hidden="true" />
                    ) : null}

                    {group.items.map((item) => {
                      const active = item.href === activeNavHref;
                      const isItemHovered = hoveredSidebarHref === item.href;
                      const itemLabel = t(item.labelKey);
                      const NavIcon = item.Icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          data-nav-active={active ? "true" : "false"}
                          aria-label={collapsed ? itemLabel : undefined}
                          onMouseEnter={(e) => {
                            router.prefetch(item.href);
                            setHoveredSidebarHref(item.href);
                            if (!collapsed) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTip({ label: itemLabel, top: rect.top + rect.height / 2 });
                          }}
                          onMouseLeave={() => {
                            setHoveredSidebarHref((cur) => (cur === item.href ? null : cur));
                            setHoveredTip(null);
                          }}
                          onFocus={(e) => {
                            router.prefetch(item.href);
                            setHoveredSidebarHref(item.href);
                            if (!collapsed) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTip({ label: itemLabel, top: rect.top + rect.height / 2 });
                          }}
                          onBlur={() => {
                            setHoveredSidebarHref((cur) => (cur === item.href ? null : cur));
                            setHoveredTip(null);
                          }}
                          className={cn(
                            "ea-focus-outline group relative flex items-center gap-3 rounded-[var(--radius-control)] py-2 text-xs font-medium transition-colors duration-[var(--duration-hover)]",
                            collapsed ? "justify-center px-2" : "px-3",
                            active
                              ? "text-[var(--ea-ink)] font-semibold"
                              : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-2)]/50"
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId={enabled ? "ea-sidebar-active" : undefined}
                              style={{ transformOrigin: "left center" }}
                              transition={enabled ? SPRINGS.liquid : INSTANT_TRANSITION}
                              className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--ea-gold-soft)] border border-[var(--ea-gold-border)] shadow-[var(--shadow-soft)]"
                            >
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[linear-gradient(180deg,var(--ea-gold-bright),var(--color-primary))]"
                              />
                            </motion.span>
                          ) : null}
                          <motion.span
                            animate={enabled && isItemHovered && !collapsed ? NAV_ICON_HOVER : { x: 0 }}
                            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                            className={cn(
                              "relative z-10 inline-flex shrink-0 items-center justify-center",
                              active ? "text-[var(--ea-primary-text)] brightness-110" : "text-current"
                            )}
                          >
                            <NavIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          </motion.span>
                          {!collapsed ? (
                            <span className="relative z-10 truncate transition-colors duration-[var(--duration-hover)]">{itemLabel}</span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
          </LayoutGroup>

          <div className="border-t border-[var(--ea-divider)] p-3 space-y-2">
            {!collapsed && user ? (
              <div className="px-2 py-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[var(--ea-ink)]">{user.name}</p>
                  <Badge tone="primary" dot={false}>
                    {userTier}
                  </Badge>
                </div>
                <p className="truncate text-[11px] text-[var(--ea-ink-muted)]">{user.email}</p>
              </div>
            ) : null}
            {user ? (
              <motion.button
                type="button"
                onClick={handleSignOut}
                whileHover={enabled ? { x: 2, transition: SPRINGS.snappy } : undefined}
                whileTap={enabled ? PRESSABLE_TARGET : undefined}
                aria-label={collapsed ? t("common.signOut") : undefined}
                className={cn(
                  "ea-focus-outline flex w-full items-center gap-2.5 rounded-[var(--radius-control)] py-2 text-xs font-medium text-[var(--ea-rose-text)] hover:bg-accent-rose/10 transition-colors duration-[var(--duration-hover)] cursor-pointer",
                  collapsed ? "justify-center px-2" : "px-3"
                )}
              >
                <ArrowRightStartOnRectangleIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                {!collapsed ? <span>{t("common.signOut")}</span> : null}
              </motion.button>
            ) : (
              <Link
                href="/login"
                className="ea-focus-outline flex w-full h-10 items-center justify-center rounded-[var(--radius-control)] bg-primary px-3 text-xs font-semibold text-white hover:brightness-110 transition-opacity duration-[var(--duration-hover)]"
              >
                {collapsed ? "In" : t("landing.signIn")}
              </Link>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="relative flex-1 flex flex-col min-w-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-16 h-96 bg-[var(--ea-ambient-wash)] z-0"
          />
          {/* Sticky Top Bar grouped into Workspace Command | Primary Action | Display Controls | Account */}
          <header
            data-app-header="true"
            className="sticky top-0 z-30 h-16 bg-[var(--ea-topbar-bg)] border-b border-[var(--ea-divider)] shadow-[var(--ea-elev-1)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3"
          >
            {enabled ? (
              <div
                ref={scrollBarRef}
                aria-hidden="true"
                style={{ transform: "scaleX(0)", transformOrigin: "left center" }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-[var(--ea-gold)] via-[var(--ea-gold-bright)] to-[var(--color-accent-emerald)] transition-transform duration-100 ease-out"
              />
            ) : null}
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Link href="/dashboard" className="lg:hidden shrink-0" aria-label="EasyAssets">
                <EasyAssetsLogo showWordmark={false} size={28} />
              </Link>
              <ScrolledPageTitle mainRef={mainRef} pathname={pathname} pageTitle={pageTitle} />
              <motion.button
                type="button"
                data-command-palette-trigger="true"
                onClick={() => window.dispatchEvent(new CustomEvent("ea:cmd-open"))}
                whileHover={enabled ? SOFT_BUTTON_HOVER : undefined}
                whileTap={enabled ? PRIMARY_BUTTON_TAP : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                aria-label="Open command palette"
                className="ea-focus-outline ml-auto sm:ml-2 flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 h-9 text-xs text-[var(--ea-ink-muted)] hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] transition-colors duration-[var(--duration-hover)] cursor-pointer sm:min-w-[200px] md:min-w-[240px]"
              >
                <MagnifyingGlassIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="hidden sm:inline truncate flex-1 text-left">
                  {t("nav.searchPlaceholder")}
                </span>
                <kbd className="hidden sm:inline-block rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-1.5 py-0.5 text-[10px] font-semibold">
                  ⌘K
                </kbd>
              </motion.button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={() => window.dispatchEvent(new CustomEvent("ea:quick-add-open"))}
                leftIcon={<PlusIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                className="hidden md:inline-flex"
              >
                {t("nav.logEntry")}
              </Button>

              {/* Grouped Display Controls Capsule (Currency + Privacy + Theme) */}
              <div className="flex items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-0.5 divide-x divide-[var(--ea-divider)]">
                <select
                  aria-label="Base currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-8 bg-transparent px-2 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none cursor-pointer tabular-nums"
                >
                  {SUPPORTED_CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {CURRENCY_CATALOG[code].symbol} {code}
                    </option>
                  ))}
                </select>

                <Tooltip content={privacyMode ? "Reveal amounts" : "Hide amounts"} side="bottom">
                  <ShellIconGlyphButton
                    enabled={enabled}
                    onClick={() => setPrivacyMode(!privacyMode)}
                    ariaLabel={privacyMode ? "Reveal amounts" : "Hide amounts"}
                    className="ea-hit-expand h-8 w-8 rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
                  >
                    {privacyMode ? (
                      <EyeSlashIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </ShellIconGlyphButton>
                </Tooltip>

                <HeaderThemeToggleButton enabled={enabled} />
              </div>

              {/* Notifications Popover */}
              <div ref={notifWrapRef} className="relative">
                <Tooltip content="Notifications" side="bottom">
                  <ShellIconGlyphButton
                    enabled={enabled}
                    onClick={() => {
                      setAvatarOpen(false);
                      setNotifOpen((o) => !o);
                    }}
                    ariaLabel="Notifications"
                    ariaExpanded={notifOpen}
                    className="h-9 w-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)]"
                    badge={
                      unreadCount > 0 ? (
                        <motion.span
                          aria-hidden="true"
                          animate={
                            enabled && !notifOpen
                              ? { scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }
                              : { scale: 1, opacity: 1 }
                          }
                          transition={
                            enabled && !notifOpen
                              ? { duration: MOTION.durations.sparkPulse, repeat: 2, ease: MOTION.easings.standard }
                              : INSTANT_TRANSITION
                          }
                          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-rose"
                        />
                      ) : null
                    }
                  >
                    <BellIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </ShellIconGlyphButton>
                </Tooltip>

                <AnimatePresence mode="popLayout">
                  {notifOpen ? (
                    <motion.div
                      variants={variants(popoverOriginVariants)}
                      initial={enabled ? "hidden" : false}
                      animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                      exit={enabled ? "exit" : undefined}
                      style={{ transformOrigin: "top right" }}
                      className="absolute right-0 mt-2 w-72 rounded-[var(--ea-radius-lg)] ea-surface-elevated p-3.5 space-y-3 z-50"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--ea-divider)] pb-2">
                        <span className="text-xs font-semibold text-[var(--ea-ink)]">Notifications</span>
                        <span className="text-[11px] font-semibold tabular-nums text-[var(--ea-primary-text)]">
                          {unreadCount} unread
                        </span>
                      </div>
                      {recentNotifs.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[var(--ea-ink-muted)]">
                          All ledger alerts reviewed.
                        </p>
                      ) : (
                        <RubberBandScroll className="space-y-1.5 max-h-56 overflow-y-auto">
                          {recentNotifs.map((n, idx) => (
                            <motion.div
                              key={n.id}
                              initial={enabled ? { opacity: 0, y: 4 } : false}
                              animate={{ opacity: 1, y: 0 }}
                              transition={
                                enabled
                                  ? { delay: idx * MOTION.stagger.fast, duration: MOTION.durations.small, ease: MOTION.easings.smoothOut }
                                  : INSTANT_TRANSITION
                              }
                              className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 py-2 text-xs"
                            >
                              <p className="font-semibold text-[var(--ea-ink)]">{n.title}</p>
                              {n.message ? (
                                <p className="text-[11px] text-[var(--ea-ink-muted)] line-clamp-2 mt-0.5">
                                  {n.message}
                                </p>
                              ) : null}
                            </motion.div>
                          ))}
                        </RubberBandScroll>
                      )}
                      <Link
                        href="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center text-xs font-semibold text-[var(--ea-primary-text)] hover:underline pt-1"
                      >
                        Open Notification Center →
                      </Link>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Avatar Menu Popover */}
              <div ref={avatarWrapRef} className="relative">
                <ShellIconGlyphButton
                  enabled={enabled}
                  onClick={() => {
                    setNotifOpen(false);
                    setAvatarOpen((o) => !o);
                  }}
                  ariaLabel="Account menu"
                  ariaExpanded={avatarOpen}
                  className="h-9 w-9 rounded-full"
                >
                  <Avatar
                    name={user?.name ?? "EasyAssets Guest"}
                    size="sm"
                    status={user ? "online" : "away"}
                    className="h-9 w-9 hover:border-[var(--ea-border-interactive)]"
                  />
                </ShellIconGlyphButton>

                <AnimatePresence mode="popLayout">
                  {avatarOpen ? (
                    <motion.div
                      variants={variants(popoverOriginVariants)}
                      initial={enabled ? "hidden" : false}
                      animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                      exit={enabled ? "exit" : undefined}
                      style={{ transformOrigin: "top right" }}
                      className="absolute right-0 mt-2 w-60 rounded-[var(--ea-radius-lg)] ea-surface-elevated p-3 space-y-2 z-50"
                    >
                      <div className="border-b border-[var(--ea-divider)] pb-2.5 px-1">
                        <p className="truncate text-xs font-semibold text-[var(--ea-ink)]">
                          {user ? user.name : "Guest Preview"}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ea-ink-muted)]">
                          {user ? `${user.email} · ${userTier}` : "Read-only sample workspace"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setLocale(locale === "en" ? "bn" : "en");
                        }}
                        className="ea-focus-outline flex w-full items-center justify-between rounded-[var(--radius-control)] px-2.5 py-2 text-xs font-medium text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] cursor-pointer transition-colors duration-[var(--duration-hover)]"
                      >
                        <span>{t("common.language")}</span>
                        <span className="font-semibold text-[var(--ea-primary-text)]">
                          {locale === "en" ? "English → বাং" : "বাংলা → EN"}
                        </span>
                      </button>

                      <AvatarThemeToggleButton
                        enabled={enabled}
                        label={t("common.theme")}
                        darkLabel={t("common.dark")}
                        lightLabel={t("common.light")}
                      />

                      <Link
                        href="/settings"
                        onClick={() => setAvatarOpen(false)}
                        className="ea-focus-outline flex w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-xs font-medium text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] transition-colors duration-[var(--duration-hover)]"
                      >
                        <Cog6ToothIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span>{t("nav.settings")}</span>
                      </Link>

                      <div className="border-t border-[var(--ea-divider)] pt-1.5">
                        {user ? (
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="flex w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-xs font-semibold text-[var(--ea-rose-text)] hover:bg-accent-rose/10 cursor-pointer"
                          >
                            <ArrowRightStartOnRectangleIcon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                            <span>{t("common.signOut")}</span>
                          </button>
                        ) : (
                          <Link
                            href="/login"
                            onClick={() => setAvatarOpen(false)}
                            className="flex w-full items-center justify-center rounded-[var(--radius-control)] bg-primary py-2 text-xs font-semibold text-white"
                          >
                            {t("landing.signIn")}
                          </Link>
                        )}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </header>

          {/* Page Main Content */}
          <main
            ref={mainRef}
            id="main-content"
            tabIndex={-1}
            className="relative z-10 flex-1 min-w-0 mx-auto w-full max-w-7xl px-4 py-[var(--space-8)] sm:px-6 lg:px-8 pb-28 lg:pb-10"
          >
            <div className="ea-print-header hidden" aria-hidden="true">
              <div className="flex items-center gap-2 font-heading font-bold text-base">
                <span>EasyAssets</span>
                <span className="text-xs font-normal text-[var(--ea-ink-secondary)]">· {pageTitle}</span>
              </div>
              <div suppressHydrationWarning className="text-xs text-[var(--ea-ink-secondary)]">
                {currency} · {pathname} · Printed {new Date().toISOString().slice(0, 10)}
              </div>
            </div>
            {children}
            <div className="ea-print-footer hidden" aria-hidden="true">
              Generated from EasyAssets workspace ({currency}) · Privacy-first personal ledger
            </div>
          </main>
          {pwaMounted ? (
            <Suspense fallback={null}>
              <PwaInstallPrompt />
            </Suspense>
          ) : null}
        </div>

        {/* Persistent Mobile Quick-Add FAB with optional Radial Action Arc */}
        <div className="lg:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2">
          <AnimatePresence mode="popLayout">
            {mobileArcOpen ? (
              <div className="relative h-0 w-0">
                {[
                  {
                    key: "scan",
                    label: "Receipt Scan",
                    x: -66,
                    y: -18,
                    onClick: () => {
                      setMobileArcOpen(false);
                      router.push("/transactions");
                    },
                    Icon: ArrowsRightLeftIcon,
                  },
                  {
                    key: "coach",
                    label: "AI Coach",
                    x: -44,
                    y: -58,
                    onClick: () => {
                      setMobileArcOpen(false);
                      router.push("/chat");
                    },
                    Icon: SparklesIcon,
                  },
                ].map((arcItem, idx) => (
                  <motion.button
                    key={arcItem.key}
                    type="button"
                    aria-label={arcItem.label}
                    onClick={arcItem.onClick}
                    initial={enabled ? { opacity: 0, x: 0, y: 12, scale: 0.6 } : false}
                    animate={{ opacity: 1, x: arcItem.x, y: arcItem.y, scale: 1 }}
                    exit={enabled ? { opacity: 0, x: 0, y: 10, scale: 0.6 } : undefined}
                    transition={
                      enabled
                        ? { ...SPRINGS.snappy, delay: idx * 0.04 }
                        : INSTANT_TRANSITION
                    }
                    className="ea-focus-outline ea-hit-expand ea-surface-elevated absolute right-1 bottom-0 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ea-gold-border)] text-[var(--ea-ink)] shadow-[var(--ea-elev-3)] cursor-pointer"
                  >
                    <arcItem.Icon className="h-4 w-4 text-[var(--ea-primary-text)]" strokeWidth={1.5} aria-hidden="true" />
                  </motion.button>
                ))}
              </div>
            ) : null}
          </AnimatePresence>

          <div className="relative flex items-center gap-1.5">
            <ShellIconGlyphButton
              enabled={enabled}
              onClick={() => setMobileArcOpen((v) => !v)}
              ariaLabel="More quick actions"
              ariaExpanded={mobileArcOpen}
              className="ea-hit-expand ea-surface-elevated h-8 w-8 rounded-full border border-[var(--ea-gold-border)] text-[var(--ea-primary-text)] shadow-[var(--ea-elev-2)]"
            >
              <motion.span
                animate={{ rotate: mobileArcOpen ? 45 : 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="inline-flex"
              >
                <SparklesIcon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </motion.span>
            </ShellIconGlyphButton>

            <ShellIconGlyphButton
              enabled={enabled}
              onClick={() => {
                setMobileArcOpen(false);
                window.dispatchEvent(new CustomEvent("ea:quick-add-open"));
              }}
              ariaLabel="Quick add transaction"
              className="h-12 w-12 rounded-full bg-[linear-gradient(180deg,var(--ea-primary-top),var(--color-primary))] text-white border border-[var(--ea-gold-border)] shadow-[var(--ea-primary-glow)] hover:brightness-110"
            >
              <PlusIcon className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
            </ShellIconGlyphButton>
          </div>
        </div>

        {/* Mobile Bottom Tab Bar with spring active indicator & safe-area inset */}
        <LayoutGroup id="ea-mobile-tab-bar">
          <nav
            data-mobile-bar="true"
            aria-label="Mobile navigation"
            className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-[var(--ea-surface)] border-t border-[var(--ea-divider)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
          >
            {MOBILE_TABS.map((tab) => {
              const active = activeNavHref === tab.href;
              const isTabHovered = hoveredMobileKey === tab.href;
              const TabIcon = tab.Icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  onMouseEnter={() => setHoveredMobileKey(tab.href)}
                  onMouseLeave={() => setHoveredMobileKey((cur) => (cur === tab.href ? null : cur))}
                  onFocus={() => setHoveredMobileKey(tab.href)}
                  onBlur={() => setHoveredMobileKey((cur) => (cur === tab.href ? null : cur))}
                  onClick={() => setHoveredMobileKey(null)}
                  className={cn(
                    "ea-focus-outline group relative flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] py-1.5 min-h-11 text-[10px] font-semibold transition-colors duration-[var(--duration-hover)]",
                    active ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId={enabled ? "ea-mobile-active-tab" : undefined}
                      transition={enabled ? SPRINGS.liquid : INSTANT_TRANSITION}
                      className="absolute inset-x-2 top-0.5 h-[3px] rounded-full bg-[linear-gradient(90deg,var(--ea-gold),var(--ea-gold-bright))]"
                    />
                  ) : null}
                  <motion.span
                    animate={enabled && isTabHovered ? NAV_ICON_HOVER : { x: 0 }}
                    transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                    className="inline-flex items-center justify-center"
                  >
                    <TabIcon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </motion.span>
                  <span className="transition-colors duration-[var(--duration-hover)]">{t(tab.labelKey)}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setHoveredMobileKey(null);
                setMobileMenuOpen(true);
              }}
              onMouseEnter={() => setHoveredMobileKey("more")}
              onMouseLeave={() => setHoveredMobileKey((cur) => (cur === "more" ? null : cur))}
              onFocus={() => setHoveredMobileKey("more")}
              onBlur={() => setHoveredMobileKey((cur) => (cur === "more" ? null : cur))}
              aria-label={t("nav.mobileMore")}
              className="ea-focus-outline flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] py-1.5 min-h-11 text-[10px] font-semibold text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] transition-colors duration-[var(--duration-hover)] cursor-pointer"
            >
              <motion.span
                animate={enabled && hoveredMobileKey === "more" ? NAV_ICON_HOVER : { x: 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="inline-flex items-center justify-center"
              >
                <Bars3Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </motion.span>
              <span className="transition-colors duration-[var(--duration-hover)]">{t("nav.mobileMore")}</span>
            </button>
          </nav>
        </LayoutGroup>

        {/* Mobile Slide-Up More Sheet */}
        {mobileMenuOpen ? (
          <Suspense fallback={null}>
            <BottomSheet
              open={mobileMenuOpen}
              onClose={() => setMobileMenuOpen(false)}
              title={t("nav.modulesTitle")}
              subtitle={t("nav.modulesSubtitle")}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    leftIcon={<PlusIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      window.dispatchEvent(new CustomEvent("ea:quick-add-open"));
                    }}
                  >
                    {t("nav.logEntry")}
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
                    <p className="ea-eyebrow text-[var(--ea-ink-muted)]">
                      {t(group.groupKey)}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map((item) => {
                        const active = pathname === item.href;
                        const ItemIcon = item.Icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            prefetch
                            onMouseEnter={() => router.prefetch(item.href)}
                            onFocus={() => router.prefetch(item.href)}
                            onClick={() => setMobileMenuOpen(false)}
                            className={cn(
                              "ea-focus-outline flex items-center gap-2 rounded-[var(--radius-control)] border px-3 py-2.5 text-xs font-medium min-h-11 transition-colors duration-[var(--duration-hover)]",
                              active
                                ? "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] border-primary/40 font-semibold"
                                : "bg-[var(--ea-surface)] text-[var(--ea-ink)] border-[var(--ea-border)] hover:bg-[var(--ea-surface-hover)]"
                            )}
                          >
                            <ItemIcon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                active ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-ink-muted)]"
                              )}
                              strokeWidth={1.5}
                              aria-hidden="true"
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
          </Suspense>
        ) : null}

        <AppOverlayControllers />
        {showScrollHud ? (
          <Suspense fallback={null}>
            <ScrollHUD />
          </Suspense>
        ) : null}
      </div>
    </SmoothScroll>
  );
}
