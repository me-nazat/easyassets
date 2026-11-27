import { describe, expect, it } from "vitest";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
  formatChartNumberTick,
  niceStep,
} from "@/lib/chart-format";
import {
  CURRENCY_CATALOG,
  SUPPORTED_CURRENCIES,
  convertCurrencyAmount,
  formatCurrency,
  formatCurrencyParts,
  getCurrencySymbol,
  toBengaliDigits,
} from "@/lib/currency";
import { computeHealthScore } from "@/lib/finance-math";
import { buildHeatmapGrid, normalizeHeatmapIntensity } from "@/lib/heatmap";
import { synthesizeFinancialInsights } from "@/lib/insights-engine";

describe("Prompt D.5 Comprehensive Core Module Unit Suite", () => {
  it("handles negative values, zero-variance, all-zero, >=1M, NaN/Infinity, and 2-char symbols in chart-format", () => {
    const [negMin, negMax] = computeNiceAxisDomain([-12000, -4000, 3000], { allowNegative: true });
    expect(negMin).toBeLessThanOrEqual(-12000);
    expect(negMax).toBeGreaterThanOrEqual(3000);
    expect(computeNiceTicks([negMin, negMax], 6).length).toBeGreaterThanOrEqual(2);

    const [flatMin, flatMax] = computeNiceAxisDomain([5000, 5000, 5000]);
    expect(flatMax).toBeGreaterThan(flatMin);

    const [zeroMin, zeroMax] = computeNiceAxisDomain([0, 0, 0]);
    expect(zeroMin).toBe(0);
    expect(zeroMax).toBeGreaterThan(0);

    const [nanMin, nanMax] = computeNiceAxisDomain([
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]);
    expect(Number.isFinite(nanMin)).toBe(true);
    expect(Number.isFinite(nanMax)).toBe(true);
    expect(nanMax).toBeGreaterThan(0);

    expect(niceStep(0)).toBeGreaterThan(0);
    expect(niceStep(Number.NaN)).toBeGreaterThan(0);

    expect(formatChartCurrencyTick(-1500000, "BDT")).toMatch(/^-\s?৳1\.5m$/);
    expect(formatChartCurrencyTick(2500000, "CAD")).toContain("C$");
    expect(formatChartCurrencyTick(2500000, "AUD")).toContain("A$");
    expect(formatChartCurrencyTick(2500000, "SGD")).toContain("S$");
    expect(formatChartNumberTick(Number.NaN)).toBe("0");
    expect(formatChartNumberTick(1_250_000)).toBe("1.3M");
  });

  it("keeps heatmap scale stable on all-zero and single non-zero day series", () => {
    expect(normalizeHeatmapIntensity(Number.NaN, 100)).toBe(0);
    expect(normalizeHeatmapIntensity(-5, 100)).toBe(0);
    expect(normalizeHeatmapIntensity(50, 0)).toBe(0);

    const zeroGrid = buildHeatmapGrid({
      dailySeries: [
        { date: "2026-11-01", earning: 0, expense: 0 },
        { date: "2026-11-02", earning: 0, expense: 0 },
      ],
      series: "expense",
      mode: "month",
      monthKey: "2026-11",
    });
    expect(zeroGrid.maxValue).toBe(0);
    expect(zeroGrid.activeDays).toBe(0);
    expect(zeroGrid.stepThresholds).toHaveLength(5);
    const allLevels = zeroGrid.weeks.flatMap((w) => w.cells.filter((c) => c.inRange).map((c) => c.level));
    expect(allLevels.length).toBe(30);
    expect(allLevels.every((lvl) => lvl === 0)).toBe(true);

    const singleGrid = buildHeatmapGrid({
      dailySeries: [{ date: "2026-11-12", earning: 0, expense: 1240 }],
      series: "expense",
      mode: "month",
      monthKey: "2026-11",
    });
    expect(singleGrid.activeDays).toBe(1);
    expect(singleGrid.maxValue).toBe(1240);
    const targetCell = singleGrid.weeks
      .flatMap((w) => w.cells)
      .find((c) => c.date === "2026-11-12");
    expect(targetCell?.level).toBe(5);
  });

  it("emits neutral non-judgmental copy from insights-engine when transaction/cash-flow data is zero", () => {
    const emptyHealth = computeHealthScore({
      monthlyIncome: 0,
      monthlyExpense: 0,
      liquidReserve: 0,
      budgetUtilizationRatio: null,
      netWorthDeltaPct: 0,
      activeDaysInMonth: 0,
    });
    const out = synthesizeFinancialInsights({
      currency: "BDT",
      transactionCount: 0,
      income: 0,
      expense: 0,
      savingsRate: 0,
      dailyActivity: [],
      budgets: [],
      health: emptyHealth,
    });

    expect(out.insights).toHaveLength(3);
    expect(out.insights.every((ins) => ins.tone === "neutral")).toBe(true);
    const joined = [
      ...out.insights.map((i) => `${i.headline} ${i.detail}`),
      out.contextualTip,
    ]
      .join(" ")
      .toLowerCase();
    expect(joined).not.toContain("outpaced");
    expect(joined).not.toContain("great job");
    expect(joined).not.toContain("overspend");
  });

  it("formats every currency in CURRENCY_CATALOG accurately including BDT and Bengali digits", () => {
    for (const code of SUPPORTED_CURRENCIES) {
      const meta = CURRENCY_CATALOG[code];
      expect(getCurrencySymbol(code)).toBe(meta.symbol);
      const formatted = formatCurrency(12345.67, code);
      expect(formatted).toContain(meta.symbol);
      const parts = formatCurrencyParts(-500, code);
      expect(parts.sign).toBe("-");
      expect(parts.symbol).toBe(meta.symbol);
      expect(parts.code).toBe(code);
    }
    expect(toBengaliDigits("0123456789")).toBe("০১২৩৪৫৬৭৮৯");
    expect(convertCurrencyAmount(100, "USD", "USD")).toBe(100);
  });
});
