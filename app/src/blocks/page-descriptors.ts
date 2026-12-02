import type { BlockDescriptor } from "./descriptors";

export interface RouteBlockComposition {
  route: string;
  label: string;
  blocks: ReadonlyArray<BlockDescriptor>;
}

/**
 * Canonical ordered block composition for every product route built from blocks.
 * Drives page assembly AND build-time block usage counts shown in `/blocks`.
 */
export const ROUTE_COMPOSITIONS: ReadonlyArray<RouteBlockComposition> = [
  {
    route: "/",
    label: "Landing",
    blocks: [
      { id: "navigation-menu", analyticsId: "landing-nav" },
      { id: "button", analyticsId: "landing-hero-cta" },
      { id: "badge", analyticsId: "landing-hero-badge" },
      { id: "marquee", analyticsId: "landing-proof-marquee" },
      { id: "carousel", analyticsId: "landing-spotlight-carousel" },
      { id: "accordion", analyticsId: "landing-faq-accordion" },
      { id: "link", analyticsId: "landing-blocks-link" },
    ],
  },
  {
    route: "/dashboard",
    label: "Dashboard",
    blocks: [
      { id: "grid", analyticsId: "dash-kpi-grid" },
      { id: "hover-card", analyticsId: "dash-account-hover" },
      { id: "chart-radar-dots", analyticsId: "dash-resilience-radar" },
      { id: "note", analyticsId: "dash-advisory-note" },
      { id: "skeleton", analyticsId: "dash-skeleton-fallback" },
    ],
  },
  {
    route: "/blocks",
    label: "Block Catalogue",
    blocks: [
      { id: "text-ribbon", analyticsId: "blocks-ribbon" },
      { id: "word-relay", analyticsId: "blocks-word-relay" },
      { id: "reading-trail", analyticsId: "blocks-trail" },
      { id: "reverb", analyticsId: "blocks-reverb" },
      { id: "melody", analyticsId: "blocks-melody" },
      { id: "corners", analyticsId: "blocks-corners" },
      { id: "figure", analyticsId: "blocks-figure" },
      { id: "gather", analyticsId: "blocks-gather" },
      { id: "measure", analyticsId: "blocks-measure" },
      { id: "line-chart", analyticsId: "blocks-line-chart" },
      { id: "chart-area-gradient", analyticsId: "blocks-area-grad" },
      { id: "rows", analyticsId: "blocks-rows" },
      { id: "toast", analyticsId: "blocks-toast" },
    ],
  },
  {
    route: "/my-month",
    label: "My Month",
    blocks: [
      { id: "tabs", analyticsId: "month-period-tabs" },
      { id: "toggle-group", analyticsId: "month-view-toggle" },
      { id: "calendar", analyticsId: "month-activity-calendar" },
      { id: "chart-bar-active", analyticsId: "month-category-bar" },
      { id: "meter", analyticsId: "month-envelope-meter" },
      { id: "fraction", analyticsId: "month-savings-fraction" },
      { id: "note", analyticsId: "month-pace-note" },
      { id: "spinner", analyticsId: "month-sync-spinner" },
    ],
  },
  {
    route: "/budget",
    label: "Budget",
    blocks: [
      { id: "slider", analyticsId: "budget-cap-slider" },
      { id: "radio-group", analyticsId: "budget-rollover-radio" },
      { id: "meter", analyticsId: "budget-envelope-meter" },
      { id: "progress", analyticsId: "budget-cap-progress" },
      { id: "chart-bar-active", analyticsId: "budget-spend-bar" },
      { id: "switch", analyticsId: "budget-alert-switch" },
      { id: "button", analyticsId: "budget-save-button" },
    ],
  },
  {
    route: "/transactions",
    label: "Transactions",
    blocks: [
      { id: "input-group", analyticsId: "tx-search-input-group" },
      { id: "toggle-group", analyticsId: "tx-type-toggle" },
      { id: "calendar", analyticsId: "tx-date-calendar" },
      { id: "rows", analyticsId: "tx-ledger-rows" },
      { id: "badge", analyticsId: "tx-status-badge" },
      { id: "hover-card", analyticsId: "tx-merchant-hover" },
      { id: "skeleton", analyticsId: "tx-loading-skeleton" },
    ],
  },
  {
    route: "/goals",
    label: "Goals",
    blocks: [
      { id: "chart-radial-text", analyticsId: "goals-readiness-radial" },
      { id: "radial-chart", analyticsId: "goals-buckets-radial" },
      { id: "fraction", analyticsId: "goals-primary-fraction" },
      { id: "progress", analyticsId: "goals-milestone-progress" },
      { id: "slider", analyticsId: "goals-contribution-slider" },
      { id: "button", analyticsId: "goals-create-button" },
      { id: "link", analyticsId: "goals-fire-link" },
    ],
  },
  {
    route: "/settings",
    label: "Settings & Shell",
    blocks: [
      { id: "avatar", analyticsId: "shell-user-avatar" },
      { id: "input-otp", analyticsId: "settings-totp-otp" },
      { id: "switch", analyticsId: "settings-privacy-switch" },
    ],
  },
];

export const PAGE_USAGE_MAP: ReadonlyMap<string, ReadonlyArray<{ route: string; label: string }>> = (() => {
  const map = new Map<string, Array<{ route: string; label: string }>>();
  for (const comp of ROUTE_COMPOSITIONS) {
    const seenOnRoute = new Set<string>();
    for (const desc of comp.blocks) {
      if (seenOnRoute.has(desc.id)) continue;
      seenOnRoute.add(desc.id);
      const list = map.get(desc.id) ?? [];
      list.push({ route: comp.route, label: comp.label });
      map.set(desc.id, list);
    }
  }
  return map;
})();

export function getBlockPageUsage(blockId: string): ReadonlyArray<{ route: string; label: string }> {
  return PAGE_USAGE_MAP.get(blockId) ?? [];
}
