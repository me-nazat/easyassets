import {
  addDaysIso,
  diffDaysInclusive,
  getMonthBounds,
  resolvePeriodRanges,
  shiftMonthKey,
  toIsoDate,
  toMonthKey,
} from "@/lib/dateUtils";
import { formatChartTimeSeriesLabels } from "@/lib/chart-format";
import { ACCOUNT_TAG_COLORS } from "@/lib/design-tokens";
import { computeHealthScore, computePercentDelta } from "@/lib/finance-math";
import { synthesizeFinancialInsights } from "@/lib/insights-engine";
import type { DashboardSummary } from "@/lib/types";

const GUEST_PREVIEW_CACHE = new Map<string, DashboardSummary>();

export function buildGuestPreviewSummary(
  currency = "BDT",
  targetMonthInput?: string,
  period = "this_month",
  customRange?: { start?: string; end?: string }
): DashboardSummary {
  const cacheKey = `${currency}|${targetMonthInput ?? ""}|${period}|${customRange?.start ?? ""}|${customRange?.end ?? ""}|${toIsoDate()}`;
  const cached = GUEST_PREVIEW_CACHE.get(cacheKey);
  if (cached) return cached;

  const ranges = resolvePeriodRanges({
    period,
    monthOverride: targetMonthInput,
    customStart: customRange?.start,
    customEnd: customRange?.end,
  });
  const targetMonth = ranges.targetMonth || toMonthKey();
  const todayIso = toIsoDate();
  const { start, end, daysInMonth } = getMonthBounds(targetMonth);

  const dailyActivity: Array<{ date: string; earning: number; expense: number }> = [];
  for (let i = 364; i >= 0; i--) {
    const d = addDaysIso(todayIso, -i);
    const dayNum = Number(d.slice(8, 10));
    const mNum = Number(d.slice(5, 7));
    const seed = (dayNum * 31 + mNum * 17) % 19;
    const earning = dayNum === 1 ? 165000 : dayNum === 15 ? 42000 : dayNum === 24 ? 18500 : 0;
    const expense =
      dayNum === 3
        ? 32000
        : seed > 4
        ? Math.round(900 + seed * 340 + (dayNum % 5 === 0 ? 2800 : 0))
        : 0;
    if (earning > 0 || expense > 0) {
      dailyActivity.push({ date: d, earning, expense });
    }
  }

  // Ensure the selected targetMonth always has entries even if future/past within bounds
  const hasTargetDays = dailyActivity.some((d) => d.date >= start && d.date <= end);
  if (!hasTargetDays) {
    for (let day = 1; day <= Math.min(daysInMonth, 28); day += 2) {
      const iso = `${targetMonth}-${String(day).padStart(2, "0")}`;
      dailyActivity.push({
        date: iso,
        earning: day === 1 ? 165000 : day === 15 ? 38000 : 0,
        expense: day === 3 ? 32000 : 1850 + (day % 7) * 650,
      });
    }
    dailyActivity.sort((a, b) => a.date.localeCompare(b.date));
  }

  const spanDays = diffDaysInclusive(ranges.start, ranges.end);
  const periodDays = dailyActivity.filter((d) => d.date >= ranges.start && d.date <= ranges.end);
  const periodFactor =
    ranges.period === "this_month"
      ? 1
      : ranges.period === "week"
        ? 0.25
        : ranges.period === "biweek"
          ? 0.48
          : ranges.period === "quarter"
            ? 2.85
            : ranges.period === "year"
              ? 11.4
              : Math.max(0.15, Math.min(12, spanDays / 30));

  const baseMonthIncome =
    dailyActivity.filter((d) => d.date >= start && d.date <= end).reduce((s, d) => s + d.earning, 0) ||
    207000;
  const baseMonthExpense =
    dailyActivity.filter((d) => d.date >= start && d.date <= end).reduce((s, d) => s + d.expense, 0) ||
    94200;

  const monthlyIncome =
    ranges.period === "this_month"
      ? baseMonthIncome
      : periodDays.reduce((s, d) => s + d.earning, 0) || Math.round(baseMonthIncome * periodFactor);
  const monthlyExpense =
    ranges.period === "this_month"
      ? baseMonthExpense
      : periodDays.reduce((s, d) => s + d.expense, 0) || Math.round(baseMonthExpense * periodFactor);
  const netSavings = monthlyIncome - monthlyExpense;
  const savingsRate =
    monthlyIncome > 0
      ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 1000) / 10
      : 0;

  const monthlyTrends: DashboardSummary["monthlyTrends"] = [];
  for (let offset = -11; offset <= 0; offset++) {
    const mKey = shiftMonthKey(targetMonth, offset);
    const label = new Date(`${mKey}-01T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
    const bump = ((offset + 12) % 4) * 6500;
    const inc = offset === 0 ? monthlyIncome : 188000 + bump;
    const exp = offset === 0 ? monthlyExpense : 96000 + ((offset + 12) % 3) * 8500;
    monthlyTrends.push({
      month: label,
      monthKey: mKey,
      income: Math.round(inc),
      expense: Math.round(exp),
      net: Math.round(inc - exp),
    });
  }

  const budgets = [
    { id: 1, category: "Food", limit: 28000, spent: 21400, currency },
    { id: 2, category: "Transport", limit: 14000, spent: 9600, currency },
    { id: 3, category: "Utilities", limit: 16000, spent: 13400, currency },
    { id: 4, category: "Shopping", limit: 15000, spent: 11200, currency },
  ];

  const catScale = monthlyExpense / 94200;
  const categoryBreakdown = [
    { category: "Housing", amount: Math.round(32000 * catScale), prevAmount: Math.round(32000 * catScale), share: 34.0 },
    { category: "Food", amount: Math.round(21400 * catScale), prevAmount: Math.round(24200 * catScale), share: 22.7 },
    { category: "Utilities", amount: Math.round(13400 * catScale), prevAmount: Math.round(11800 * catScale), share: 14.2 },
    { category: "Shopping", amount: Math.round(11200 * catScale), prevAmount: Math.round(14600 * catScale), share: 11.9 },
    { category: "Transport", amount: Math.round(9600 * catScale), prevAmount: Math.round(10900 * catScale), share: 10.2 },
    { category: "Health", amount: Math.round(6600 * catScale), prevAmount: Math.round(8000 * catScale), share: 7.0 },
  ];

  const liquidCash = 485000;
  const netWorth = 1920000;
  const healthBreakdown = computeHealthScore({
    monthlyIncome,
    monthlyExpense,
    liquidReserve: liquidCash,
    budgetUtilizationRatio: 55600 / 73000,
    netWorthDeltaPct: 5.8,
    activeDaysInMonth: periodDays.length || 16,
  });

  const baseDate = new Date(`${targetMonth}-01T00:00:00Z`);
  const rawNwTimeline: Array<{ mKey: string; actual: number | null; projected: number | null }> = [];
  for (let i = -11; i <= 0; i++) {
    const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() + i, 1));
    const mKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const actualVal = Math.round(netWorth + i * 74000);
    rawNwTimeline.push({
      mKey,
      actual: actualVal,
      projected: i === 0 ? actualVal : null,
    });
  }
  for (let i = 1; i <= 6; i++) {
    const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() + i, 1));
    const mKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    rawNwTimeline.push({
      mKey,
      actual: null,
      projected: Math.round(netWorth + i * 95000),
    });
  }
  const nwLabels = formatChartTimeSeriesLabels(
    rawNwTimeline.map((pt) => pt.mKey),
    "month"
  );
  const netWorthTimeline: DashboardSummary["netWorthTimeline"] = rawNwTimeline.map((pt, idx) => ({
    month: nwLabels[idx],
    monthKey: pt.mKey,
    actual: pt.actual,
    projected: pt.projected,
  }));

  const { insights, contextualTip, alerts } = synthesizeFinancialInsights({
    currency,
    transactionCount: 18,
    income: monthlyIncome,
    expense: monthlyExpense,
    savingsRate,
    dailyActivity: periodDays,
    budgets,
    health: healthBreakdown,
  });

  const periodTransactions: DashboardSummary["periodTransactions"] = [
    { id: 1, type: "earning", amount: 165000, originalAmount: 165000, originalCurrency: currency, currency, category: "Salary", description: "Monthly Compensation", date: `${targetMonth}-01` },
    { id: 2, type: "expense", amount: 32000, originalAmount: 32000, originalCurrency: currency, currency, category: "Housing", description: "Apartment Rent & Maintenance", date: `${targetMonth}-03` },
    { id: 3, type: "earning", amount: 42000, originalAmount: 345, originalCurrency: "USD", currency, category: "Freelance", description: "Advisory Retainer (USD)", date: `${targetMonth}-15` },
    { id: 4, type: "expense", amount: 6850, originalAmount: 6850, originalCurrency: currency, currency, category: "Food", description: "Unimart & Shwapno Groceries", date: `${targetMonth}-08` },
    { id: 5, type: "expense", amount: 5200, originalAmount: 5200, originalCurrency: currency, currency, category: "Utilities", description: "DESCO & Fibre Broadband", date: `${targetMonth}-11` },
    { id: 6, type: "expense", amount: 4400, originalAmount: 4400, originalCurrency: currency, currency, category: "Transport", description: "Uber & Fuel Top-up", date: `${targetMonth}-17` },
    { id: 7, type: "expense", amount: 6600, originalAmount: 6600, originalCurrency: currency, currency, category: "Health", description: "Annual Lab Diagnostics", date: `${targetMonth}-19` },
    { id: 8, type: "expense", amount: 11200, originalAmount: 11200, originalCurrency: currency, currency, category: "Shopping", description: "Desk Accessories & Apparel", date: `${targetMonth}-22` },
  ];

  const prevIncome = Math.round(194000 * periodFactor);
  const prevExpense = Math.round(101500 * periodFactor);
  const prevSavings = prevIncome - prevExpense;

  const result: DashboardSummary = {
    period: ranges.period,
    periodLabel: ranges.label,
    targetMonth,
    currency,
    netWorth,
    liquidCash,
    monthlyIncome,
    monthlyExpense,
    netSavings,
    savingsRate,
    previousPeriod: {
      income: prevIncome,
      expense: prevExpense,
      netSavings: prevSavings,
      savingsRate: 47.7,
    },
    deltas: {
      incomePct: computePercentDelta(monthlyIncome, prevIncome),
      expensePct: computePercentDelta(monthlyExpense, prevExpense),
      netSavingsPct: computePercentDelta(netSavings, prevSavings),
      netWorthPct: 5.8,
    },
    sparklines: {
      netWorth: netWorthTimeline.filter((p) => p.actual !== null).slice(-6).map((p) => p.actual ?? 0),
      liquidCash: [390000, 410000, 430000, 445000, 468000, 485000],
      income: monthlyTrends.slice(-6).map((m) => m.income),
      expense: monthlyTrends.slice(-6).map((m) => m.expense),
      netSavings: monthlyTrends.slice(-6).map((m) => m.net),
    },
    healthScore: healthBreakdown.score,
    healthBreakdown,
    accounts: [
      { id: 1, name: "City Bank Savings", type: "bank", currency, balance: 390000, colorTag: ACCOUNT_TAG_COLORS.primary },
      { id: 2, name: "bKash Wallet", type: "mobile_wallet", currency, balance: 52000, colorTag: ACCOUNT_TAG_COLORS.emerald },
      { id: 3, name: "Cash Reserve", type: "cash", currency, balance: 43000, colorTag: ACCOUNT_TAG_COLORS.amber },
    ],
    budgets,
    categoryBreakdown,
    monthlyTrends,
    dailyActivity,
    netWorthTimeline,
    periodTransactions,
    recentTransactions: periodTransactions,
    insights,
    contextualTip,
    alerts,
    dashboardLayout: null,
  };
  if (GUEST_PREVIEW_CACHE.size >= 8) {
    const firstKey = GUEST_PREVIEW_CACHE.keys().next().value;
    if (firstKey !== undefined) GUEST_PREVIEW_CACHE.delete(firstKey);
  }
  GUEST_PREVIEW_CACHE.set(cacheKey, result);
  return result;
}
