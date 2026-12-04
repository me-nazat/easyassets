import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import enDict from "@/locales/en.json";
import bnDict from "@/locales/bn.json";
import { SIDEBAR_GROUPS, resolveActiveSidebarHref } from "@/components/layout/AppShell";
import { AnimatedCounter, resolveCounterDeltaDirection } from "@/components/ui/AnimatedCounter";
import { Button, IconButton } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";
import { MotionTabPanel } from "@/components/ui/MotionList";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { MOTION, SPRINGS } from "@/lib/motion";
import { ChartSvgText, ChartXAxisTick, CurrencyYAxisTick } from "@/components/charts/kit";
import { formatCurrencyParts } from "@/lib/currency";
import {
  computeForecastConfidenceBands,
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
  formatChartNumberTick,
  formatChartTimeSeriesLabels,
  formatChartTimeTick,
  prepareCategoryDonutSeries,
  sliceNetWorthTimeline,
} from "@/lib/chart-format";
import { buildHeatmapGrid, computeHeatmapMonthHeaders } from "@/lib/heatmap";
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
import { Sparkline } from "@/components/charts/Sparkline";
import {
  CategoryPolarAreaChart,
  MonthlySmallMultiplesGrid,
  PeriodDivergingComparison,
} from "@/components/charts/AdvancedCharts";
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
  GoalBulletBar,
} from "@/components/charts/diagrams";
import {
  EMPTY_ILLUSTRATION_KEYS,
  EmptyIllustration,
  FeatureDiagram,
  FlowDiagram,
  ProcessDiagram,
} from "@/components/illustrations";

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

    // Non-negative series must never slip into negative axis domains even when allowNegative is true
    const cashFlowDomain = computeNiceAxisDomain([0, 185000, 98400, 78700], {
      allowNegative: true,
      fallbackMax: 25000,
    });
    expect(cashFlowDomain[0]).toBeGreaterThanOrEqual(0);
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

    // 1. Verify Sparkline returns null (empty markup) for empty, single-point, and flat series,
    //    and renders SVG cleanly for 2+ non-flat points
    expect(renderToStaticMarkup(createElement(Sparkline, { values: [] }))).toBe("");
    expect(renderToStaticMarkup(createElement(Sparkline, { values: [500] }))).toBe("");
    expect(renderToStaticMarkup(createElement(Sparkline, { values: [1200, 1200, 1200] }))).toBe("");
    const validSparkHtml = renderToStaticMarkup(
      createElement(Sparkline, { values: [100, 240], currency: "BDT", deltaTint: true })
    );
    expect(validSparkHtml).toContain("<svg");
    expect(validSparkHtml).toContain("<path");

    // 2. Verify >= 18 distinct EmptyIllustration keys render token-based SVG without hardcoded hex
    expect(EMPTY_ILLUSTRATION_KEYS.length).toBeGreaterThanOrEqual(18);
    for (const kind of EMPTY_ILLUSTRATION_KEYS) {
      const svgHtml = renderToStaticMarkup(createElement(EmptyIllustration, { kind }));
      expect(svgHtml).toContain("<svg");
      expect(svgHtml).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }

    // 3. Verify diagram primitives and new chart components render SSR cleanly
    const processHtml = renderToStaticMarkup(
      createElement(ProcessDiagram, {
        steps: [
          { id: "1", step: "01", title: "Step 1", description: "Capture" },
          { id: "2", step: "02", title: "Step 2", description: "Track" },
          { id: "3", step: "03", title: "Step 3", description: "Simulate" },
        ],
      })
    );
    expect(processHtml).toContain("Step 1");

    const flowHtml = renderToStaticMarkup(
      createElement(FlowDiagram, {
        nodes: [
          { id: "a", label: "Input" },
          { id: "b", label: "Output" },
        ],
      })
    );
    expect(flowHtml).toContain("Input");

    const featureHtml = renderToStaticMarkup(createElement(FeatureDiagram));
    expect(featureHtml).toContain("EasyAssets Kernel");

    const polarHtml = renderToStaticMarkup(
      createElement(CategoryPolarAreaChart, {
        data: preview.categoryBreakdown,
        currency: "BDT",
      })
    );
    expect(polarHtml).toContain('data-chart-state="ready"');

    const gridHtml = renderToStaticMarkup(
      createElement(MonthlySmallMultiplesGrid, {
        data: preview.monthlyTrends,
        currency: "BDT",
      })
    );
    expect(gridHtml).toContain('data-chart-state="ready"');

    const divHtml = renderToStaticMarkup(
      createElement(PeriodDivergingComparison, {
        data: preview.categoryBreakdown,
        currency: "BDT",
      })
    );
    expect(divHtml).toContain('data-chart-state="ready"');

    const goalBulletHtml = renderToStaticMarkup(
      createElement(GoalBulletBar, {
        name: "Emergency",
        saved: 250000,
        target: 500000,
        currency: "BDT",
      })
    );
    expect(goalBulletHtml).toContain('role="meter"');

    // 4. Verify ChartEmptyState renders an action CTA when empty
    expect(
      renderToStaticMarkup(createElement(NetWorthForecastChart, { data: [], currency: "BDT" }))
    ).toContain("Add an account");
    expect(
      renderToStaticMarkup(
        createElement(SpendingTrendsAreaChart, {
          data: [{ month: "Nov", income: 0, expense: 0, net: 0 }],
          currency: "BDT",
        })
      )
    ).toContain("Add a transaction");
    expect(
      renderToStaticMarkup(
        createElement(BudgetWaterfallDiagram, {
          monthlyIncome: 0,
          budgets: [],
          currency: "BDT",
        })
      )
    ).toContain("Create a budget");
  });

  it("splits currency symbols, digits, and signs cleanly across BDT, USD, EUR, INR, and Bengali numerals", () => {
    const bdt = formatCurrencyParts(1234567.89, "BDT");
    expect(bdt.symbol).toBe("৳");
    expect(bdt.digits).toContain("1");
    expect(bdt.sign).toBe("");
    expect(bdt.full.startsWith("৳")).toBe(true);

    const bnBdt = formatCurrencyParts(1234567.89, "BDT", { numerals: "bengali" });
    expect(bnBdt.symbol).toBe("৳");
    expect(bnBdt.digits).toContain("১");
    expect(bnBdt.digits).not.toMatch(/[0-9]/);

    expect(formatCurrencyParts(-1234567.89, "USD")).toMatchObject({ symbol: "$", sign: "-" });
    expect(formatCurrencyParts(1234567.89, "EUR")).toMatchObject({ symbol: "€", sign: "" });
    expect(formatCurrencyParts(1234567.89, "INR")).toMatchObject({ symbol: "₹", sign: "" });

    const latinMoneyHtml = renderToStaticMarkup(
      createElement(Money, { value: 1234567.89, currency: "BDT" })
    );
    expect(latinMoneyHtml).toContain('data-currency="BDT"');
    expect(latinMoneyHtml).toContain('class="ea-currency-symbol ea-taka-glyph"');
    expect(latinMoneyHtml).toContain(">৳<");
    expect(latinMoneyHtml).toContain(bdt.digits);

    const bengaliMoneyHtml = renderToStaticMarkup(
      createElement(Money, { value: 1234567.89, currency: "BDT", numerals: "bengali" })
    );
    expect(bengaliMoneyHtml).toContain('lang="bn"');
    expect(bengaliMoneyHtml).toContain("৳");
    expect(bengaliMoneyHtml).toContain(bnBdt.digits);
  });

  it("guarantees unique single-use Heroicons across every consolidated sidebar destination and 100% i18n key parity", () => {
    const flatItems = SIDEBAR_GROUPS.flatMap((g) => g.items);
    const iconNames = flatItems.map((i) => i.iconName);
    const hrefs = flatItems.map((i) => i.href);
    expect(new Set(iconNames).size).toBe(iconNames.length);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).not.toContain("/wealth-goals");
    expect(hrefs).not.toContain("/benchmarks");

    function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
      return Object.entries(obj).flatMap(([k, v]) => {
        const key = prefix ? `${prefix}.${k}` : k;
        return v && typeof v === "object" && !Array.isArray(v)
          ? flattenKeys(v as Record<string, unknown>, key)
          : [key];
      });
    }
    const enKeys = flattenKeys(enDict).sort();
    const bnKeys = flattenKeys(bnDict).sort();
    expect(enKeys).toEqual(bnKeys);
  });

  it("renders chart & SVG ticks with resolved token font-family and Bengali Taka tspan glyphs", () => {
    const yTickHtml = renderToStaticMarkup(
      createElement(
        "svg",
        null,
        createElement(CurrencyYAxisTick, {
          x: 60,
          y: 20,
          payload: { value: 3_000_000 },
          formatter: (v) => formatChartCurrencyTick(v, "BDT"),
        })
      )
    );
    expect(yTickHtml).toContain("font-family:var(--font-sans)");
    expect(yTickHtml).toContain("var(--font-bengali)");
    expect(yTickHtml).toContain("৳");
    expect(yTickHtml).toContain("3m");

    const xTickHtml = renderToStaticMarkup(
      createElement(
        "svg",
        null,
        createElement(ChartXAxisTick, { x: 40, y: 200, payload: { value: "Jan '27" } })
      )
    );
    expect(xTickHtml).toContain('font-family="var(--font-sans)"');
    expect(xTickHtml).toContain("Jan &#x27;27");

    const svgTextHtml = renderToStaticMarkup(
      createElement(
        "svg",
        null,
        createElement(
          ChartSvgText,
          { x: 10, y: 10 },
          formatChartCurrencyTick(72100, "BDT", { fixedDecimals: 1 })
        )
      )
    );
    expect(svgTextHtml).toContain('font-family="var(--font-sans)"');
    expect(svgTextHtml).toContain("var(--font-bengali)");
    expect(svgTextHtml).toContain("72.1k");

    const preview = buildGuestPreviewSummary("BDT", "2026-11");
    const wfHtml = renderToStaticMarkup(
      createElement(BudgetWaterfallDiagram, {
        monthlyIncome: preview.monthlyIncome,
        budgets: preview.budgets,
        currency: "BDT",
      })
    );
    const textMatches = [...wfHtml.matchAll(/<text\b[^>]*>/g)];
    expect(textMatches.length).toBeGreaterThan(0);
    for (const m of textMatches) {
      expect(m[0]).toContain('font-family="var(--font-sans)"');
    }
  });

  it("computes collision-free heatmap month headers across 13-month year boundary ranges", () => {
    const grid = buildHeatmapGrid({
      dailySeries: [{ date: "2026-11-15", earning: 50000, expense: 12000 }],
      series: "expense",
      mode: "year",
      endDate: "2026-11-26",
    });
    const headers = computeHeatmapMonthHeaders(grid.weeks, 16, 38, 28);
    expect(headers.length).toBeGreaterThanOrEqual(10);
    for (let i = 1; i < headers.length; i++) {
      expect(headers[i].leftPx - headers[i - 1].leftPx).toBeGreaterThanOrEqual(38);
      expect(headers[i - 1].spanWidthPx).toBeGreaterThanOrEqual(38);
    }
    expect(headers.some((h) => /Jan '26|Jan/.test(h.label))).toBe(true);
  });

  it("disambiguates crossing year-boundary month ticks without duplicates", () => {
    const range13M = [
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
      "2027-03",
      "2027-04",
      "2027-05",
      "2027-06",
      "2027-07",
      "2027-08",
      "2027-09",
      "2027-10",
      "2027-11",
    ];
    const formatted = formatChartTimeSeriesLabels(range13M, "month");
    expect(formatted).toContain("Jan '27");
    expect(formatted[0]).toBe("Nov '26");
    expect(formatted[formatted.length - 1]).toBe("Nov '27");
    expect(new Set(formatted).size).toBe(formatted.length);
  });

  it("clamps non-negative waterfall domains at 0 and unifies step label decimals", () => {
    const wfHtml = renderToStaticMarkup(
      createElement(BudgetWaterfallDiagram, {
        monthlyIncome: 120000,
        budgets: [
          { category: "Housing", limit: 35000, spent: 32000 },
          { category: "Food", limit: 25000, spent: 21400 },
          { category: "Utilities", limit: 15000, spent: 13400 },
        ],
        currency: "BDT",
      })
    );
    const diagramMatch = wfHtml.match(
      /<svg[^>]*aria-label="Budget deduction waterfall diagram"[\s\S]*?<\/svg>/
    );
    expect(diagramMatch).not.toBeNull();
    const svgMarkup = diagramMatch?.[0] ?? "";
    const yTickMatches = [...svgMarkup.matchAll(/<text[^>]*text-anchor="end"[^>]*>([\s\S]*?)<\/text>/g)].map(
      (m) => m[1] ?? ""
    );
    expect(yTickMatches.length).toBeGreaterThanOrEqual(2);
    for (const tickMarkup of yTickMatches) {
      const plainTick = tickMarkup.replace(/<[^>]*>/g, "");
      expect(plainTick).not.toContain("-");
    }
    expect(svgMarkup).toContain("৳</tspan>0");
    expect(svgMarkup).toContain("120.0k");
    expect(svgMarkup).toContain("32.0k");
    expect(svgMarkup).toContain("21.4k");
    expect(svgMarkup).toContain("13.4k");
  });

  it("generates donut arcs and interactive legend rows from the same top-5 + Other series summing to 100%", () => {
    const rawCats = [
      { category: "Housing", amount: 32000, share: 30.8 },
      { category: "Food", amount: 21400, share: 20.6 },
      { category: "Utilities", amount: 13400, share: 12.9 },
      { category: "Shopping", amount: 11200, share: 10.8 },
      { category: "Transport", amount: 9600, share: 9.2 },
      { category: "Health", amount: 6600, share: 6.3 },
      { category: "Education", amount: 5800, share: 5.6 },
      { category: "Travel", amount: 4000, share: 3.8 },
    ];
    const grouped = prepareCategoryDonutSeries(rawCats, 5);
    expect(grouped).toHaveLength(6);
    expect(grouped[0].category).toBe("Housing");
    expect(grouped[5].category).toBe("Other");
    const totalPct = Math.round(grouped.reduce((s, g) => s + g.share, 0) * 10) / 10;
    expect(totalPct).toBe(100);

    const donutHtml = renderToStaticMarkup(
      createElement(CategoryAllocationDonut, { data: rawCats, currency: "BDT" })
    );
    const sliceAria = [...donutHtml.matchAll(/role="button"[^>]*aria-label="([^":]+):/g)].map(
      (m) => m[1]
    );
    expect(sliceAria).toEqual(["Housing", "Food", "Utilities", "Shopping", "Transport", "Other"]);
    for (const item of grouped) {
      expect(donutHtml).toContain(`>${item.category}<`);
    }

    const polarHtml = renderToStaticMarkup(
      createElement(CategoryPolarAreaChart, { data: rawCats, currency: "BDT" })
    );
    const polarAria = [...polarHtml.matchAll(/role="button"[^>]*aria-label="([^":]+):/g)].map(
      (m) => m[1]
    );
    expect(polarAria).toEqual(["Housing", "Food", "Utilities", "Shopping", "Transport", "Other"]);
  });

  it("resolves strictly one active sidebar destination per route including nested tool pages", () => {
    const routes = [
      "/dashboard",
      "/overview",
      "/analytics",
      "/forecast",
      "/transactions",
      "/transactions/42/file/tok",
      "/tours",
      "/tours/new",
      "/tours/18",
      "/settings",
    ];
    for (const r of routes) {
      const active = resolveActiveSidebarHref(r);
      const matches = SIDEBAR_GROUPS.flatMap((g) => g.items).filter((i) => i.href === active);
      expect(matches).toHaveLength(1);
    }
  });

  it("enforces motion contract tokens, diff-gated counter directions, OdometerNumber, and MotionTabPanel SSR parity", () => {
    expect(MOTION.drag.dismissVelocity).toBe(500);
    expect(MOTION.viewport.standard.margin).toBe("-80px");
    expect(MOTION.stagger.maxRowStagger).toBe(12);
    expect(SPRINGS.cursor.stiffness).toBe(200);

    expect(resolveCounterDeltaDirection(100, 100.001)).toBe("flat");
    expect(resolveCounterDeltaDirection(100, 108)).toBe("up");
    expect(resolveCounterDeltaDirection(100, 92)).toBe("down");

    const odoHtml = renderToStaticMarkup(
      createElement(OdometerNumber, { value: 125.32, currency: "BDT" })
    );
    expect(odoHtml).toContain("ea-taka-glyph");
    expect(odoHtml).toContain("125.32");

    const ctrHtml = renderToStaticMarkup(
      createElement(AnimatedCounter, { value: 192000, currency: "BDT" })
    );
    expect(ctrHtml).toContain("data-counter-tint=\"idle\"");
    expect(ctrHtml).toContain("192,000");

    const tabHtml = renderToStaticMarkup(
      createElement(
        MotionTabPanel,
        { panelKey: "rates", direction: 1 },
        createElement("div", null, "Rates Grid")
      )
    );
    expect(tabHtml).toContain("Rates Grid");
  });

  it("collapses single-source Sankey flows, merges <1% micro-flows into Other, and satisfies exact inflow conservation", () => {
    const base = buildGuestPreviewSummary("BDT", "2026-11");
    const singleSource = {
      ...base,
      monthlyIncome: 100000,
      monthlyExpense: 62400,
      periodTransactions: [
        {
          id: 99,
          type: "earning" as const,
          amount: 100000,
          originalAmount: 100000,
          originalCurrency: "BDT",
          currency: "BDT",
          category: "Salary",
          description: "Salary",
          date: "2026-11-01",
        },
      ],
      categoryBreakdown: [
        { category: "Housing", amount: 35000, share: 56.1 },
        { category: "Food", amount: 26600, share: 42.6 },
        { category: "Gifts", amount: 500, share: 0.8 },   // <1% of 100k inflow
        { category: "Fees", amount: 300, share: 0.5 },    // <1% of 100k inflow
      ],
    };

    const collapsed = deriveCashFlowSankeyData(singleSource);
    expect(collapsed.isEmpty).toBe(false);
    expect(collapsed.collapsedSingleSource).toBe(true);
    expect(collapsed.nodes.filter((n) => n.column === 0)).toHaveLength(1);
    expect(collapsed.nodes[0].label).toBe("Income");
    expect(collapsed.nodes.some((n) => n.column === 2)).toBe(false);
    const otherNode = collapsed.nodes.find((n) => n.label === "Other");
    expect(otherNode).toBeDefined();
    expect(otherNode?.mergedBreakdown?.map((m) => m.label)).toEqual(["Gifts", "Fees"]);
    expect(collapsed.reconciliation.isBalanced).toBe(true);
    expect(collapsed.reconciliation.totalInflows + collapsed.reconciliation.reserveDraw).toBe(
      collapsed.reconciliation.totalOutflows + collapsed.reconciliation.netSavings
    );

    const deficitSummary = {
      ...singleSource,
      monthlyIncome: 50000,
      monthlyExpense: 62400,
      periodTransactions: [
        {
          id: 99,
          type: "earning" as const,
          amount: 50000,
          originalAmount: 50000,
          originalCurrency: "BDT",
          currency: "BDT",
          category: "Salary",
          description: "Salary",
          date: "2026-11-01",
        },
      ],
    };
    const deficitFlow = deriveCashFlowSankeyData(deficitSummary);
    expect(deficitFlow.collapsedSingleSource).toBe(false);
    expect(deficitFlow.reconciliation.reserveDraw).toBe(12400);
    expect(deficitFlow.reconciliation.isBalanced).toBe(true);
    expect(deficitFlow.reconciliation.totalInflows + deficitFlow.reconciliation.reserveDraw).toBe(
      deficitFlow.reconciliation.totalOutflows + deficitFlow.reconciliation.netSavings
    );
  });

  it("enforces Mastery Pass Part A & B invariants across HealthGauge, Heatmap, Waterfall, DebtTimeline, and Radar", () => {
    const preview = buildGuestPreviewSummary("BDT", "2026-11");

    // 1. HealthScoreGauge renders ChartFrame sr-only table + composite x / y score
    const verifiedHealth = verifyHealthScoreBreakdown(preview.healthBreakdown);
    expect(verifiedHealth.score).toBe(verifiedHealth.pillarSum);
    const gaugeHtml = renderToStaticMarkup(
      createElement(HealthScoreGauge, { breakdown: preview.healthBreakdown })
    );
    expect(gaugeHtml).toContain('role="img"');
    expect(gaugeHtml).toContain('aria-details="');
    expect(gaugeHtml).toContain("<table");
    expect(gaugeHtml).toContain("/ 100");

    // 2. Heatmap omits static hover instruction clutter & renders visible min->max gradient scale
    const hmHtml = renderToStaticMarkup(
      createElement(ActivityHeatmap, {
        dailySeries: preview.dailyActivity,
        currency: "BDT",
        mode: "year",
      })
    );
    expect(hmHtml).not.toContain("Hover or select any cell");
    expect(hmHtml).toContain('data-heatmap-legend="scale"');

    // 3. Waterfall carries % of income per step and ensures small steps maintain visible >=4px height
    const wf = deriveBudgetWaterfallData({
      monthlyIncome: 200000,
      budgets: [
        { category: "Housing", limit: 40000, spent: 35000 },
        { category: "MicroCap", limit: 1000, spent: 400 },
      ],
    });
    expect(wf.steps[1].pctOfIncome).toBe(17.5);
    const wfHtml = renderToStaticMarkup(
      createElement(BudgetWaterfallDiagram, {
        monthlyIncome: 200000,
        budgets: [
          { category: "Housing", limit: 40000, spent: 35000 },
          { category: "MicroCap", limit: 1000, spent: 400 },
        ],
        currency: "BDT",
      })
    );
    expect(wfHtml).toContain('height="4"');

    // 4. Debt timeline reports Mon YYYY target label + minimum-only interest savings
    const debt = deriveDebtComparisonData(
      [
        { name: "Card A", balance: 45000, aprPct: 24, minimumPayment: 2500 },
        { name: "Loan B", balance: 85000, aprPct: 12, minimumPayment: 3500 },
      ],
      6000,
      "avalanche"
    );
    expect(debt.debtFreeDateLabel).toMatch(/^[A-Z][a-z]{2} \d{4}$/);
    expect(debt.interestSavedVsMinimum).toBeGreaterThan(0);
    expect(debt.series[0].monthsRemaining).toBe(debt.avalancheMonths);
    const debtHtml = renderToStaticMarkup(
      createElement(DebtPayoffTimelineDiagram, {
        debts: [{ name: "Card A", balance: 45000, aprPct: 24, minimumPayment: 2500 }],
        extraMonthly: 2000,
        strategy: "avalanche",
        currency: "BDT",
      })
    );
    expect(debtHtml).toContain("Debt-free:");

    // 5. Radar includes 20/40/60/80/100 ring scale markers + accessible table
    const radarHtml = renderToStaticMarkup(
      createElement(FinancialHealthRadarDiagram, { breakdown: preview.healthBreakdown })
    );
    for (const ringLabel of ["20", "40", "60", "80", "100"]) {
      expect(radarHtml).toContain(`>${ringLabel}<`);
    }

    // 6. NetWorthForecastChart renders Actual/Projected legend above chart + ChartFrame accessibility attrs
    const nwHtml = renderToStaticMarkup(
      createElement(NetWorthForecastChart, { data: preview.netWorthTimeline, currency: "BDT" })
    );
    expect(nwHtml).toContain("Actual");
    expect(nwHtml).toContain("Projected");
    expect(nwHtml).toContain('aria-details="');

    // 7. Hash-seeded category palette guarantees identical colors across independent subsets (Donut vs Budget vs Reports)
    const sliceA = renderToStaticMarkup(
      createElement(CategoryAllocationDonut, {
        data: [
          { category: "Housing", amount: 30000, share: 60 },
          { category: "Food", amount: 20000, share: 40 },
        ],
        currency: "BDT",
      })
    );
    const sliceB = renderToStaticMarkup(
      createElement(CategoryAllocationDonut, {
        data: [
          { category: "Utilities", amount: 25000, share: 50 },
          { category: "Food", amount: 25000, share: 50 },
        ],
        currency: "BDT",
      })
    );
    const expectedFoodVar = `var(--ea-chart-${hashCategorySlot("Food") + 1})`;
    expect(sliceA).toContain(expectedFoodVar);
    expect(sliceB).toContain(expectedFoodVar);
  });

  it("enforces fluid UI invariants: Sparkline trend coloring, width-reserved Button loading, IconButton label, AnimatedCounter delta, and single active sidebar item", () => {
    // 1. Sparkline colors by trend sign by default even when card accent tone="primary"
    const upSparkHtml = renderToStaticMarkup(
      createElement(Sparkline, {
        values: [100, 120, 145],
        tone: "primary",
        labels: ["Jan", "Feb", "Mar"],
        tooltip: true,
        currency: "BDT",
      })
    );
    const downSparkHtml = renderToStaticMarkup(
      createElement(Sparkline, {
        values: [180, 140, 110],
        tone: "primary",
        invertDelta: false,
        labels: ["Jan", "Feb", "Mar"],
        tooltip: true,
        currency: "BDT",
      })
    );
    expect(upSparkHtml).toContain("var(--color-accent-emerald)");
    expect(downSparkHtml).toContain("var(--color-accent-rose)");

    // 2. Button loading keeps label width in flow and announces accessible spinner
    const btnHtml = renderToStaticMarkup(
      createElement(Button, { loading: true }, "Save Budget")
    );
    expect(btnHtml).toContain("Save Budget");
    expect(btnHtml).toContain('aria-hidden="true"');
    expect(btnHtml).toContain("Loading");

    const iconBtnHtml = renderToStaticMarkup(
      createElement(IconButton, { label: "Delete transaction" }, createElement("span", null, "X"))
    );
    expect(iconBtnHtml).toContain('aria-label="Delete transaction"');

    // 3. AnimatedCounter exposes tint contract and delta direction helper
    const counterHtml = renderToStaticMarkup(
      createElement(AnimatedCounter, { value: 42500, currency: "BDT", durationMs: 400 })
    );
    expect(counterHtml).toContain('data-counter-tint="idle"');
    expect(counterHtml).toContain("duration-[var(--duration-tint)]");
    expect(resolveCounterDeltaDirection(100, 120)).toBe("up");
    expect(resolveCounterDeltaDirection(120, 100)).toBe("down");
    expect(resolveCounterDeltaDirection(100, 100.001)).toBe("flat");

    // 4. Every sidebar route resolves to at most one active href (/analytics vs /forecast never collide)
    const allSidebarHrefs = SIDEBAR_GROUPS.flatMap((g) => g.items.map((item) => item.href));
    for (const href of allSidebarHrefs) {
      const resolved = resolveActiveSidebarHref(href);
      expect(resolved).toBe(href);
      const matching = allSidebarHrefs.filter((candidate) => candidate === resolved);
      expect(matching).toHaveLength(1);
    }
    expect(resolveActiveSidebarHref("/overview")).toBe("/analytics");
    expect(resolveActiveSidebarHref("/analytics")).toBe("/analytics");
    expect(resolveActiveSidebarHref("/forecast")).toBe("/forecast");
    expect(resolveActiveSidebarHref("/overview")).not.toBe(resolveActiveSidebarHref("/forecast"));
  });

  it("enforces 12-month boundary year labels, NetWorth range slices, Donut prevAmount deltas, empty Sankey guard, and Debt end annotations", () => {
    // 1. Strict 12-month window crossing Dec -> Jan labels BOTH years at boundary
    const range12M = [
      "2025-12",
      "2026-01",
      "2026-02",
      "2026-03",
      "2026-04",
      "2026-05",
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
    ];
    const boundaryLabels = formatChartTimeSeriesLabels(range12M, "month");
    expect(boundaryLabels[0]).toBe("Dec '25");
    expect(boundaryLabels[1]).toBe("Jan '26");
    expect(new Set(boundaryLabels).size).toBe(12);

    // 2. NetWorthForecastChart range switching + +-8% confidence band legend
    const preview = buildGuestPreviewSummary("BDT", "2026-11");
    expect(sliceNetWorthTimeline(preview.netWorthTimeline, "1M")).toHaveLength(4);
    expect(sliceNetWorthTimeline(preview.netWorthTimeline, "3M")).toHaveLength(6);
    expect(sliceNetWorthTimeline(preview.netWorthTimeline, "6M")).toHaveLength(12);
    expect(sliceNetWorthTimeline(preview.netWorthTimeline, "ALL")).toHaveLength(18);
    const nwHtml = renderToStaticMarkup(
      createElement(NetWorthForecastChart, { data: preview.netWorthTimeline, currency: "BDT" })
    );
    expect(nwHtml).toContain("±8% Band");
    expect(nwHtml).toContain(">1M<");
    expect(nwHtml).toContain(">ALL<");

    // 3. SpendingTrendsAreaChart renders cleanly with real dailyActivity & guards empty state
    const trendsWithDailyHtml = renderToStaticMarkup(
      createElement(SpendingTrendsAreaChart, {
        data: preview.monthlyTrends,
        dailyActivity: preview.dailyActivity,
        currency: "BDT",
      })
    );
    expect(trendsWithDailyHtml).toContain('data-chart-state="ready"');

    // 4. CategoryAllocationDonut derives MoM deltaPct from prevAmount cleanly without NaN/undefined
    const donutHtml = renderToStaticMarkup(
      createElement(CategoryAllocationDonut, {
        data: preview.categoryBreakdown,
        currency: "BDT",
      })
    );
    expect(donutHtml).toContain("Other");
    expect(donutHtml).not.toContain("undefined%");

    // 5. DebtPayoffTimelineDiagram exposes minimum-only savings + Debt-free horizon
    const debtHtml = renderToStaticMarkup(
      createElement(DebtPayoffTimelineDiagram, {
        debts: [
          { name: "Card A", balance: 45000, aprPct: 24, minimumPayment: 2500 },
          { name: "Loan B", balance: 85000, aprPct: 12, minimumPayment: 3500 },
        ],
        extraMonthly: 6000,
        strategy: "avalanche",
        currency: "BDT",
      })
    );
    expect(debtHtml).toContain("interest vs minimum-only");
    expect(debtHtml).toContain("Debt-free:");

    // 6. Zeroed Sankey payload renders designed empty CTA instead of bare diagram
    const emptySankeyHtml = renderToStaticMarkup(
      createElement(CashFlowSankeyDiagram, {
        summary: {
          ...preview,
          monthlyIncome: 0,
          monthlyExpense: 0,
          periodTransactions: [],
          categoryBreakdown: [],
        },
        currency: "BDT",
      })
    );
    expect(emptySankeyHtml).toContain('data-chart-state="empty"');
    expect(emptySankeyHtml).toContain("/transactions");
  });
});
