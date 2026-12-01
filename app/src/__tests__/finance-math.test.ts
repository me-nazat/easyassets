import { describe, expect, it } from "vitest";
import {
  calculateFireProjection,
  computeHealthScore,
  computePercentDelta,
  deltaSemantics,
  simulateDebtPayoff,
  simulateWhatIfYear,
  solveMinimalSettlements,
} from "@/lib/finance-math";
import {
  computeNiceAxisDomain,
  formatChartCurrencyTick,
  formatChartNumberTick,
} from "@/lib/chart-format";
import { convertCurrencyAmount, formatCurrency, fromMinorUnits, toMinorUnits } from "@/lib/currency";
import { getMondayWeekdayIndex, resolvePeriodRanges, toMonthKey } from "@/lib/dateUtils";
import { buildHeatmapGrid, normalizeHeatmapIntensity } from "@/lib/heatmap";
import { synthesizeFinancialInsights } from "@/lib/insights-engine";
import { ApiError } from "@/lib/api-errors";
import { BADGE_CATALOG, computeUserTier } from "@/lib/badges";
import { recordTelemetry } from "@/lib/telemetry";

describe("EasyAssets financial, chart, heatmap & insights engines", () => {
  it("converts minor units deterministically without float drift", () => {
    expect(toMinorUnits(1234.56)).toBe(123456);
    expect(fromMinorUnits(123456)).toBe(1234.56);
    expect(formatCurrency(1500, "BDT")).toContain("৳");
  });

  it("converts between BDT and USD using rate table", () => {
    const usd = convertCurrencyAmount(1215, "BDT", "USD", { USD: 1, BDT: 121.5 });
    expect(Math.round(usd)).toBe(10);
  });

  it("enforces health score === exact sum of 5 sub-scores across all profiles", () => {
    const empty = computeHealthScore({
      monthlyIncome: 0,
      monthlyExpense: 0,
      liquidReserve: 0,
      budgetUtilizationRatio: null,
      netWorthDeltaPct: 0,
      activeDaysInMonth: 0,
    });
    expect(empty.score).toBe(0);
    expect(
      empty.savingsPoints +
        empty.budgetPoints +
        empty.emergencyPoints +
        empty.netWorthPoints +
        empty.consistencyPoints
    ).toBe(empty.score);

    const healthy = computeHealthScore({
      monthlyIncome: 150000,
      monthlyExpense: 90000,
      liquidReserve: 450000,
      budgetUtilizationRatio: 0.78,
      netWorthDeltaPct: 5,
      activeDaysInMonth: 20,
    });
    expect(healthy.score).toBeGreaterThanOrEqual(70);
    expect(healthy.score).toBeLessThanOrEqual(100);
    expect(
      healthy.savingsPoints +
        healthy.budgetPoints +
        healthy.emergencyPoints +
        healthy.netWorthPoints +
        healthy.consistencyPoints
    ).toBe(healthy.score);
  });

  it("resolves periods defaulting to current month with matching previous period", () => {
    const ref = new Date("2026-11-26T10:00:00Z");
    const m = resolvePeriodRanges({ period: "this_month", referenceDate: ref });
    expect(m.targetMonth).toBe("2026-11");
    expect(m.start).toBe("2026-11-01");
    expect(m.end).toBe("2026-11-30");
    expect(m.prevStart).toBe("2026-10-01");
    expect(m.prevEnd).toBe("2026-10-31");

    const custom = resolvePeriodRanges({
      period: "custom",
      customStart: "2026-11-10",
      customEnd: "2026-11-19",
      referenceDate: ref,
    });
    expect(custom.prevStart).toBe("2026-10-31");
    expect(custom.prevEnd).toBe("2026-11-09");
    expect(toMonthKey(ref)).toBe("2026-11");
    expect(getMondayWeekdayIndex("2026-11-23")).toBe(0); // Monday
  });

  it("formats chart currency/number ticks and prevents collapsed zero axis domains", () => {
    expect(formatChartCurrencyTick(150000, "BDT")).toContain("৳");
    expect(formatChartCurrencyTick(0, "USD")).toBe("$0");
    expect(formatChartNumberTick(12500)).toBe("12.5K");
    expect(computeNiceAxisDomain([0, 0, 0], { fallbackMax: 5000 })).toEqual([0, 5000]);
    const [min, max] = computeNiceAxisDomain([12000, 48000]);
    expect(min).toBe(0);
    expect(max).toBeGreaterThan(48000);
  });

  it("builds normalized earnings and expenses heatmaps safely even when all values are zero", () => {
    expect(normalizeHeatmapIntensity(0, 0)).toBe(0);
    expect(normalizeHeatmapIntensity(500, 500)).toBe(5);

    const zeroGrid = buildHeatmapGrid({
      dailySeries: [],
      series: "earning",
      mode: "month",
      monthKey: "2026-11",
    });
    expect(zeroGrid.maxValue).toBe(0);
    expect(zeroGrid.weeks.every((w) => w.cells.every((c) => c.level === 0))).toBe(true);

    const activeGrid = buildHeatmapGrid({
      dailySeries: [
        { date: "2026-11-01", earning: 100000, expense: 1000 },
        { date: "2026-11-05", earning: 0, expense: 10000 },
      ],
      series: "expense",
      mode: "month",
      monthKey: "2026-11",
    });
    expect(activeGrid.maxValue).toBe(10000);
    expect(activeGrid.activeDays).toBe(2);
    const cells = activeGrid.weeks.flatMap((w) => w.cells).filter((c) => c.inRange);
    expect(cells.find((c) => c.date === "2026-11-05")?.level).toBe(5);
    expect(cells.find((c) => c.date === "2026-11-01")?.level).toBe(1);
  });

  it("synthesizes contradiction-free insights and neutral empty-state messages", () => {
    const emptyHealth = computeHealthScore({
      monthlyIncome: 0,
      monthlyExpense: 0,
      liquidReserve: 0,
      budgetUtilizationRatio: null,
      netWorthDeltaPct: 0,
      activeDaysInMonth: 0,
    });
    const emptyRes = synthesizeFinancialInsights({
      currency: "BDT",
      transactionCount: 0,
      income: 0,
      expense: 0,
      savingsRate: 0,
      dailyActivity: [],
      budgets: [],
      health: emptyHealth,
    });
    expect(emptyRes.insights.every((i) => i.tone === "neutral")).toBe(true);

    const deficitRes = synthesizeFinancialInsights({
      currency: "BDT",
      transactionCount: 4,
      income: 50000,
      expense: 75000,
      savingsRate: -50,
      dailyActivity: [{ date: "2026-11-10", earning: 50000, expense: 75000 }],
      budgets: [{ category: "Food", limit: 20000, spent: 5000 }],
      health: emptyHealth,
    });
    const budgetMsg = deficitRes.insights.find((i) => i.id === "budget_pressure")?.detail ?? "";
    expect(budgetMsg).toContain("deficit");
  });

  it("computes percent deltas, FIRE tiers, what-if, settlements & debt payoff", () => {
    expect(computePercentDelta(120, 100)).toBe(20);
    const regular = calculateFireProjection({
      currentNetWorth: 1000000,
      monthlySavings: 40000,
      annualReturnPct: 8,
      annualSpending: 600000,
      currentAge: 30,
      targetAge: 45,
      mode: "regular",
    });
    const fat = calculateFireProjection({
      currentNetWorth: 1000000,
      monthlySavings: 40000,
      annualReturnPct: 8,
      annualSpending: 600000,
      currentAge: 30,
      targetAge: 45,
      mode: "fat",
    });
    expect(regular.fireNumber).toBe(15000000);
    expect(fat.fireNumber).toBe(22500000);
    expect(regular.swrTable).toHaveLength(4);

    const sim = simulateWhatIfYear({
      baseNetWorth: 500000,
      monthlyIncome: 100000,
      monthlyExpense: 60000,
      incomeDeltaPct: 10,
      diningDeltaPct: 0,
      transportDeltaPct: 0,
      shoppingDeltaPct: 0,
      extraMonthlySavings: 5000,
      oneTimeEvent: 0,
    });
    expect(sim.months).toHaveLength(13);
    expect(sim.projected12MDelta).toBeGreaterThan(0);

    const transfers = solveMinimalSettlements([
      { name: "Amina", netPaid: 300 },
      { name: "Rafiq", netPaid: -100 },
      { name: "Tariq", netPaid: -200 },
    ]);
    expect(transfers).toHaveLength(2);
    expect(transfers.reduce((s, t) => s + t.amount, 0)).toBe(300);

    const debts = [
      { name: "Card A", balance: 50000, aprPct: 24, minPayment: 2000 },
      { name: "Loan B", balance: 80000, aprPct: 10, minPayment: 3000 },
    ];
    const avalanche = simulateDebtPayoff(debts, 5000, "avalanche");
    const snowball = simulateDebtPayoff(debts, 5000, "snowball");
    expect(avalanche.months).toBeGreaterThan(0);
    expect(avalanche.totalInterest).toBeLessThanOrEqual(snowball.totalInterest);

    // Telemetry logger, error types, and 15-badge tier progression
    expect(() => recordTelemetry("unit_test_event", { ok: true })).not.toThrow();
    const err = new ApiError(422, "VALIDATION_ERROR", "Invalid payload");
    expect(err.status).toBe(422);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(BADGE_CATALOG).toHaveLength(15);
    expect(computeUserTier(0)).toBe("Bronze");
    expect(computeUserTier(3)).toBe("Silver");
    expect(computeUserTier(7)).toBe("Gold");
    expect(computeUserTier(11)).toBe("Platinum");
  });

  it("enforces zero-delta invariant on What-If forecast when all slider deltas are 0", () => {
    const simZero = simulateWhatIfYear({
      baseNetWorth: 1920000.45,
      monthlyIncome: 123456.78,
      monthlyExpense: 78901.23,
      incomeDeltaPct: 0,
      diningDeltaPct: 0,
      transportDeltaPct: 0,
      shoppingDeltaPct: 0,
      extraMonthlySavings: 0,
      oneTimeEvent: 0,
    });
    expect(simZero.simulatedSurplus).toBe(simZero.baseSurplus);
    expect(simZero.projected12MDelta).toBe(0);
    for (const pt of simZero.months) {
      expect(pt.simulated).toBe(pt.baseline);
    }
  });

  it("maps directional delta semantics uniformly across income, expenses, savings, and net worth", () => {
    const expDown = deltaSemantics("expense", -3.4);
    expect(expDown.tone).toBe("emerald");
    expect(expDown.arrow).toBe("trending_down");
    expect(expDown.title).toContain("Spending fell 3.4%");

    const expUp = deltaSemantics("expense", 8.2);
    expect(expUp.tone).toBe("rose");
    expect(expUp.arrow).toBe("trending_up");

    const incDown = deltaSemantics("income", -6.5);
    expect(incDown.tone).toBe("rose");
    expect(incDown.arrow).toBe("trending_down");

    const flat = deltaSemantics("savings", -1.4);
    expect(flat.tone).toBe("amber");
  });
});
