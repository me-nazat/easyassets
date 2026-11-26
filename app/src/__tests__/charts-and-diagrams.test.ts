import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  computeForecastConfidenceBands,
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
  formatChartNumberTick,
  formatChartTimeTick,
} from "@/lib/chart-format";
import {
  assignCategoryColorSlots,
  CHART_SERIES_VARS,
  getCategoryColorVar,
  hashCategorySlot,
} from "@/lib/design-tokens";
import {
  derive24PointSparkline,
  deriveBudgetWaterfallData,
  deriveCashFlowSankeyData,
  deriveDebtComparisonData,
  deriveHealthRadarPillars,
} from "@/lib/diagram-data";
import { computeHealthScore, verifyHealthScoreBreakdown } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import {
  CashFlowBarComparison,
  CategoryAllocationDonut,
  HealthScoreGauge,
  NetWorthForecastChart,
  SpendingTrendsAreaChart,
} from "@/components/charts/WealthCharts";
import {
  BudgetBulletBar,
  BudgetWaterfallDiagram,
  CashFlowSankeyDiagram,
  DebtPayoffTimelineDiagram,
  FinancialHealthRadarDiagram,
} from "@/components/charts/diagrams";

describe("Unified Chart Language, Palette & Diagrams Regression Suite", () => {
  it("formats compact currency ticks cleanly without version-like or stacked decimal strings", () => {
    expect(formatChartCurrencyTick(1200, "BDT")).toBe("৳1.2k");
    expect(formatChartCurrencyTick(150000, "BDT")).toBe("৳150k");
    expect(formatChartCurrencyTick(2_400_000, "USD")).toBe("$2.4m");
    expect(formatChartCurrencyTick(-4500, "USD")).toBe("-$4.5k");
    expect(formatChartCurrencyTick(0, "BDT")).toBe("৳0");
    expect(formatChartCurrencyTick(Number.NaN, "USD")).toBe("$0");
    expect(formatChartNumberTick(12500)).toBe("12.5K");

    expect(formatChartTimeTick("2026-11-12", "day")).toBe("12 Nov");
    expect(formatChartTimeTick("2026-11", "month")).toBe("Nov");
    expect(formatChartTimeTick("Nov 26", "month")).toBe("Nov");
    expect(formatChartTimeTick("2026-01-01", "year")).toBe("2026");
  });

  it("produces monotonic <= 6 ticks and prevents fractional stacked currency ticks", () => {
    const sampleSets: number[][] = [
      [0, 0, 0],
      [0.2, 0.9],
      [1200, 4800, 9500],
      [-15000, 42000],
      [150000, 1950000],
    ];

    for (const values of sampleSets) {
      const domain = computeNiceAxisDomain(values, {
        allowNegative: values.some((v) => v < 0),
        fallbackMax: 1000,
      });
      expect(domain[1]).toBeGreaterThan(domain[0]);
      const ticks = computeNiceTicks(domain, 6);
      expect(ticks.length).toBeLessThanOrEqual(6);
      expect(ticks.length).toBeGreaterThanOrEqual(2);

      for (let i = 1; i < ticks.length; i++) {
        expect(ticks[i]).toBeGreaterThan(ticks[i - 1]);
      }

      const labels = ticks.map((t) => formatChartCurrencyTick(t, "BDT"));
      // Ensure zero stacked duplicates and zero corrupted "v0.2" / fractional strings
      expect(new Set(labels).size).toBe(labels.length);
      for (const lbl of labels) {
        expect(lbl).not.toMatch(/var\(|^v\d|NaN|undefined|৳0\.[1-9]/);
      }
    }
  });

  it("maintains deterministic category palette assignments across calls and permutations", () => {
    expect(CHART_SERIES_VARS).toHaveLength(10);
    expect(hashCategorySlot("Food")).toBe(hashCategorySlot("food"));
    expect(hashCategorySlot("Food")).toBe(hashCategorySlot("  FOOD "));
    expect(getCategoryColorVar("Food")).toBe(getCategoryColorVar("food"));

    const cats = ["Food", "Housing", "Transport", "Utilities", "Shopping", "Health"];
    const slotMap = assignCategoryColorSlots(cats);
    expect(slotMap.size).toBe(cats.length);
    expect(new Set(slotMap.values()).size).toBe(cats.length);
    // Primary anchor keeps its canonical hash slot
    expect(slotMap.get("Food")).toBe(hashCategorySlot("Food"));
  });

  it("enforces runtime invariant that HealthScoreGauge score === sum of 5 pillars", () => {
    const healthy = computeHealthScore({
      monthlyIncome: 180000,
      monthlyExpense: 95000,
      liquidReserve: 500000,
      budgetUtilizationRatio: 0.72,
      netWorthDeltaPct: 6,
      activeDaysInMonth: 20,
    });
    const verified = verifyHealthScoreBreakdown(healthy);
    expect(verified.isConsistent).toBe(true);
    expect(verified.score).toBe(verified.pillarSum);

    // Guard against corrupted score=0 while breakdown pillars carry positive points
    const corrupted = {
      ...healthy,
      score: 0,
      savingsPoints: 25,
      budgetPoints: 20,
      emergencyPoints: 15,
      netWorthPoints: 10,
      consistencyPoints: 8,
    };
    const reconciled = verifyHealthScoreBreakdown(corrupted);
    expect(reconciled.isConsistent).toBe(false);
    expect(reconciled.score).toBe(78);

    const html = renderToStaticMarkup(createElement(HealthScoreGauge, { breakdown: corrupted }));
    expect(html).toContain("78");
    expect(html).toContain("25");
  });

  it("renders empty states instead of bare axes across every chart & diagram when given zeroed data", () => {
    const netWorthHtml = renderToStaticMarkup(
      createElement(NetWorthForecastChart, { data: [], currency: "BDT" })
    );
    expect(netWorthHtml).toContain('data-chart-state="empty"');
    expect(netWorthHtml).not.toContain("recharts-cartesian-grid");

    const trendsHtml = renderToStaticMarkup(
      createElement(SpendingTrendsAreaChart, {
        data: [{ month: "Nov", income: 0, expense: 0, net: 0 }],
        currency: "BDT",
      })
    );
    expect(trendsHtml).toContain('data-chart-state="empty"');
    expect(trendsHtml).not.toContain("recharts-cartesian-grid");

    const donutHtml = renderToStaticMarkup(
      createElement(CategoryAllocationDonut, { data: [], currency: "BDT" })
    );
    expect(donutHtml).toContain('data-chart-state="empty"');

    const barHtml = renderToStaticMarkup(
      createElement(CashFlowBarComparison, {
        data: [{ label: "Current", income: 0, expense: 0 }],
        currency: "BDT",
      })
    );
    expect(barHtml).toContain('data-chart-state="empty"');

    const hmHtml = renderToStaticMarkup(
      createElement(ActivityHeatmap, {
        dailySeries: [],
        currency: "BDT",
        mode: "year",
      })
    );
    expect(hmHtml).toContain("No calendar activity recorded yet");

    const sankeyHtml = renderToStaticMarkup(
      createElement(CashFlowSankeyDiagram, { summary: null, currency: "BDT" })
    );
    expect(sankeyHtml).toContain('data-chart-state="empty"');

    const wfHtml = renderToStaticMarkup(
      createElement(BudgetWaterfallDiagram, {
        monthlyIncome: 0,
        budgets: [],
        currency: "BDT",
      })
    );
    expect(wfHtml).toContain('data-chart-state="empty"');

    const debtHtml = renderToStaticMarkup(
      createElement(DebtPayoffTimelineDiagram, {
        debts: [],
        extraMonthly: 0,
        strategy: "avalanche",
        currency: "BDT",
      })
    );
    expect(debtHtml).toContain('data-chart-state="empty"');
  });

  it("derives valid Sankey, Waterfall, Debt Timeline, Radar, 24-pt Sparkline & Confidence Band payloads", () => {
    const preview = buildGuestPreviewSummary("BDT", "2026-11");

    const sankey = deriveCashFlowSankeyData(preview);
    expect(sankey.isEmpty).toBe(false);
    expect(sankey.nodes.some((n) => n.column === 0)).toBe(true);
    expect(sankey.nodes.some((n) => n.column === 1)).toBe(true);
    expect(sankey.nodes.some((n) => n.column === 2)).toBe(true);
    expect(sankey.links.length).toBeGreaterThanOrEqual(3);

    const bands = computeForecastConfidenceBands(preview.netWorthTimeline, 0.08);
    const futureBands = bands.filter((b) => b.actual === null && b.projected !== null);
    expect(futureBands.length).toBe(6);
    for (const b of futureBands) {
      expect(b.confidenceUpper!).toBeGreaterThan(b.projected!);
      expect(b.confidenceLower!).toBeLessThan(b.projected!);
    }

    const waterfall = deriveBudgetWaterfallData({
      monthlyIncome: preview.monthlyIncome,
      budgets: preview.budgets,
    });
    expect(waterfall.isEmpty).toBe(false);
    expect(waterfall.steps[0].kind).toBe("income");
    expect(waterfall.steps[waterfall.steps.length - 1].kind).toBe("net");

    const debtComp = deriveDebtComparisonData(
      [
        { name: "Card A", balance: 45000, aprPct: 24, minimumPayment: 2500 },
        { name: "Loan B", balance: 85000, aprPct: 12, minimumPayment: 3500 },
      ],
      6000,
      "avalanche"
    );
    expect(debtComp.isEmpty).toBe(false);
    expect(debtComp.avalancheMonths).toBeGreaterThan(0);
    expect(debtComp.avalancheMonths).toBeLessThanOrEqual(debtComp.snowballMonths);
    expect(debtComp.milestones).toHaveLength(2);

    const radar = deriveHealthRadarPillars(preview.healthBreakdown);
    expect(radar.pillars).toHaveLength(5);
    expect(radar.totalScore).toBe(preview.healthScore);

    const spark24 = derive24PointSparkline(preview.sparklines.netWorth);
    expect(spark24).toHaveLength(24);

    // Verify full SVG diagrams render clean accessible DOM on SSR
    const fullSankeyHtml = renderToStaticMarkup(
      createElement(CashFlowSankeyDiagram, { summary: preview, currency: "BDT" })
    );
    expect(fullSankeyHtml).toContain('data-chart-state="ready"');
    expect(fullSankeyHtml).toContain("<table");

    const fullRadarHtml = renderToStaticMarkup(
      createElement(FinancialHealthRadarDiagram, { breakdown: preview.healthBreakdown })
    );
    expect(fullRadarHtml).toContain("Savings");
    expect(fullRadarHtml).toContain("<polygon");

    const fullBulletHtml = renderToStaticMarkup(
      createElement(BudgetBulletBar, {
        category: "Food",
        spent: 29500,
        limit: 25000,
        projected: 31000,
        currency: "BDT",
      })
    );
    expect(fullBulletHtml).toContain('role="meter"');
    expect(fullBulletHtml).toContain("Food");
  });
});
