import { convertCurrencyAmount } from "@/lib/currency";
import {
  addDaysIso,
  getMonthBounds,
  resolvePeriodRanges,
  shiftMonthKey,
  toIsoDate,
} from "@/lib/dateUtils";
import { computeHealthScore, computePercentDelta } from "@/lib/finance-math";
import { formatChartTimeSeriesLabels } from "@/lib/chart-format";
import { synthesizeFinancialInsights } from "@/lib/insights-engine";
import { getUsdExchangeRates } from "@/lib/rates";
import type { DashboardSummary } from "@/lib/types";
import { listAccountsForUser } from "@/repositories/accounts.repo";
import {
  listBudgetsForUser,
  listNetWorthForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";
import { findUserById } from "@/repositories/users.repo";

export async function buildDashboardSummary(
  userId: number,
  baseCurrency: string,
  period = "this_month",
  monthOverride?: string,
  customStart?: string,
  customEnd?: string
): Promise<DashboardSummary> {
  const ranges = resolvePeriodRanges({
    period,
    monthOverride,
    customStart,
    customEnd,
  });

  const [yearStr, monthStr] = ranges.targetMonth.split("-");
  const todayIso = toIsoDate();
  const yearAgoIso = addDaysIso(todayIso, -365);

  const [{ rates }, user, accounts, txs, budgets, netWorthItems] = await Promise.all([
    getUsdExchangeRates(),
    findUserById(userId),
    listAccountsForUser(userId),
    listTransactionsForUser(userId, { limit: 2500 }),
    listBudgetsForUser(userId, Number(monthStr), Number(yearStr)),
    listNetWorthForUser(userId),
  ]);

  const toBase = (minor: number, currency: string) =>
    convertCurrencyAmount(minor / 100, currency, baseCurrency, rates);

  const liquidCash = accounts.reduce(
    (sum, acc) => sum + toBase(acc.currentBalanceMinor, acc.currency),
    0
  );

  // Separate explicit asset/liability items vs historical snapshot markers
  const latestLedgerEntries = netWorthItems.filter((item) => item.kind !== "snapshot");
  const ledgerNetWorth = latestLedgerEntries.reduce((sum, item) => {
    const val = toBase(item.amountMinor, item.currency);
    return sum + (item.kind === "liability" ? -val : val);
  }, 0);

  const netWorth = liquidCash + ledgerNetWorth;

  const filterTx = txs.filter(
    (tx) => tx.date >= ranges.start && tx.date <= ranges.end
  );
  const prevFilterTx = txs.filter(
    (tx) => tx.date >= ranges.prevStart && tx.date <= ranges.prevEnd
  );

  const sumType = (list: typeof txs, type: "earning" | "expense") =>
    list
      .filter((t) => t.type === type)
      .reduce((sum, t) => sum + toBase(t.amountMinor, t.currency), 0);

  const monthlyIncome = sumType(filterTx, "earning");
  const monthlyExpense = sumType(filterTx, "expense");
  const netSavings = monthlyIncome - monthlyExpense;
  const savingsRate =
    monthlyIncome > 0
      ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 1000) / 10
      : 0;

  const prevIncome = sumType(prevFilterTx, "earning");
  const prevExpense = sumType(prevFilterTx, "expense");
  const prevSavings = prevIncome - prevExpense;
  const prevSavingsRate =
    prevIncome > 0
      ? Math.round(((prevIncome - prevExpense) / prevIncome) * 1000) / 10
      : 0;

  // Net worth delta from snapshots or surplus ratio
  const snapshotRows = netWorthItems
    .filter((i) => i.kind === "snapshot")
    .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
  let netWorthDeltaPct = 0;
  if (snapshotRows.length >= 2) {
    const latestSnap = toBase(snapshotRows[snapshotRows.length - 1].amountMinor, snapshotRows[snapshotRows.length - 1].currency);
    const prevSnap = toBase(snapshotRows[snapshotRows.length - 2].amountMinor, snapshotRows[snapshotRows.length - 2].currency);
    netWorthDeltaPct = computePercentDelta(latestSnap, prevSnap);
  } else if (netWorth > 0 && netSavings !== 0) {
    netWorthDeltaPct = Math.round((netSavings / Math.max(1, netWorth)) * 1000) / 10;
  }

  const categoryTotals = new Map<string, number>();
  for (const tx of filterTx) {
    if (tx.type !== "expense") continue;
    const amt = toBase(tx.amountMinor, tx.currency);
    categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + amt);
  }

  const prevCategoryTotals = new Map<string, number>();
  for (const tx of prevFilterTx) {
    if (tx.type !== "expense") continue;
    const amt = toBase(tx.amountMinor, tx.currency);
    prevCategoryTotals.set(tx.category, (prevCategoryTotals.get(tx.category) ?? 0) + amt);
  }

  const allExpenseCats = new Set([...categoryTotals.keys(), ...prevCategoryTotals.keys()]);
  const categoryBreakdown = [...allExpenseCats]
    .map((category) => {
      const amount = categoryTotals.get(category) ?? 0;
      const prevAmount = prevCategoryTotals.get(category) ?? 0;
      return {
        category,
        amount: Math.round(amount * 100) / 100,
        prevAmount: Math.round(prevAmount * 100) / 100,
        share: monthlyExpense > 0 ? Math.round((amount / monthlyExpense) * 1000) / 10 : 0,
      };
    })
    .filter((item) => item.amount > 0 || item.prevAmount > 0)
    .sort((a, b) => b.amount - a.amount);

  const budgetSummaries = budgets.map((b) => {
    const spent = categoryTotals.get(b.category) ?? 0;
    return {
      id: b.id,
      category: b.category,
      limit: Math.round(toBase(b.limitMinor, b.currency) * 100) / 100,
      spent: Math.round(spent * 100) / 100,
      currency: baseCurrency,
    };
  });

  const totalBudgetLimit = budgetSummaries.reduce((s, b) => s + b.limit, 0);
  const totalBudgetSpent = budgetSummaries.reduce((s, b) => s + b.spent, 0);
  const budgetUtilizationRatio =
    totalBudgetLimit > 0 ? totalBudgetSpent / totalBudgetLimit : null;

  const activeDays = new Set(filterTx.map((t) => t.date)).size;
  const healthBreakdown = computeHealthScore({
    monthlyIncome,
    monthlyExpense,
    liquidReserve: Math.max(0, liquidCash),
    budgetUtilizationRatio,
    netWorthDeltaPct,
    activeDaysInMonth: activeDays,
  });

  // Daily activity series covering full 365 days + any selected target month
  const dailyMap = new Map<string, { earning: number; expense: number }>();
  const targetBounds = getMonthBounds(ranges.targetMonth);
  const collectStart = yearAgoIso < targetBounds.start ? yearAgoIso : targetBounds.start;
  const collectEnd = todayIso > targetBounds.end ? todayIso : targetBounds.end;

  for (const tx of txs) {
    if (tx.date < collectStart || tx.date > collectEnd) continue;
    if (tx.type !== "earning" && tx.type !== "expense") continue;
    const existing = dailyMap.get(tx.date) ?? { earning: 0, expense: 0 };
    const amt = toBase(tx.amountMinor, tx.currency);
    if (tx.type === "earning") existing.earning += amt;
    else existing.expense += amt;
    dailyMap.set(tx.date, existing);
  }

  const dailyActivity = [...dailyMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, sums]) => ({
      date,
      earning: Math.round(sums.earning * 100) / 100,
      expense: Math.round(sums.expense * 100) / 100,
    }));

  // 12-month cash flow trend ending in targetMonth
  const monthlyTrends: DashboardSummary["monthlyTrends"] = [];
  for (let offset = -11; offset <= 0; offset++) {
    const mKey = shiftMonthKey(ranges.targetMonth, offset);
    const mTxs = txs.filter((t) => t.date.startsWith(mKey));
    const inc = Math.round(sumType(mTxs, "earning") * 100) / 100;
    const exp = Math.round(sumType(mTxs, "expense") * 100) / 100;
    const label = new Date(`${mKey}-01T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
    monthlyTrends.push({
      month: label,
      monthKey: mKey,
      income: inc,
      expense: exp,
      net: Math.round((inc - exp) * 100) / 100,
    });
  }

  // Historical + 6M AI projection net-worth timeline
  const avgMonthlyNet =
    monthlyTrends.slice(-6).reduce((s, m) => s + m.net, 0) /
    Math.max(1, monthlyTrends.slice(-6).filter((m) => m.income > 0 || m.expense > 0).length);

  const snapByMonth = new Map<string, number>();
  for (const s of snapshotRows) {
    snapByMonth.set(s.recordedDate.slice(0, 7), Math.round(toBase(s.amountMinor, s.currency)));
  }

  const rawTimeline: Array<{ mKey: string; actual: number | null; projected: number | null }> = [];
  const baseRefDate = new Date(`${ranges.targetMonth}-01T00:00:00Z`);
  for (let i = -11; i <= 0; i++) {
    const d = new Date(
      Date.UTC(baseRefDate.getUTCFullYear(), baseRefDate.getUTCMonth() + i, 1)
    );
    const mKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const snapVal = snapByMonth.get(mKey);
    const fallbackActual = Math.max(
      0,
      Math.round(netWorth + i * Math.max(0, avgMonthlyNet * 0.72))
    );
    const actualVal = i === 0 ? Math.round(netWorth) : snapVal ?? fallbackActual;
    rawTimeline.push({
      mKey,
      actual: actualVal,
      projected: i === 0 ? actualVal : null,
    });
  }
  const projRate = Number.isFinite(avgMonthlyNet) ? avgMonthlyNet : 0;
  for (let i = 1; i <= 6; i++) {
    const d = new Date(
      Date.UTC(baseRefDate.getUTCFullYear(), baseRefDate.getUTCMonth() + i, 1)
    );
    const mKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const projectedVal = Math.max(0, Math.round(netWorth + i * Math.max(0, projRate)));
    rawTimeline.push({
      mKey,
      actual: null,
      projected: projectedVal,
    });
  }
  const timelineLabels = formatChartTimeSeriesLabels(
    rawTimeline.map((pt) => pt.mKey),
    "month"
  );
  const timeline: DashboardSummary["netWorthTimeline"] = rawTimeline.map((pt, idx) => ({
    month: timelineLabels[idx],
    monthKey: pt.mKey,
    actual: pt.actual,
    projected: pt.projected,
  }));

  const periodDailyActivity = dailyActivity.filter(
    (d) => d.date >= ranges.start && d.date <= ranges.end
  );

  const { insights, contextualTip, alerts } = synthesizeFinancialInsights({
    currency: baseCurrency,
    transactionCount: filterTx.length,
    income: monthlyIncome,
    expense: monthlyExpense,
    savingsRate,
    dailyActivity: periodDailyActivity,
    budgets: budgetSummaries,
    health: healthBreakdown,
  });

  const last6Months = monthlyTrends.slice(-6);
  const sparklines = {
    netWorth: timeline.filter((t) => t.actual !== null).slice(-6).map((t) => t.actual ?? 0),
    liquidCash: last6Months.map((_, idx) =>
      Math.max(0, Math.round(liquidCash * (0.86 + idx * 0.028)))
    ),
    income: last6Months.map((m) => m.income),
    expense: last6Months.map((m) => m.expense),
    netSavings: last6Months.map((m) => m.net),
  };

  const mapTx = (tx: (typeof txs)[number]) => ({
    id: tx.id,
    type: tx.type,
    amount: Math.round(toBase(tx.amountMinor, tx.currency) * 100) / 100,
    originalAmount: tx.amountMajor,
    originalCurrency: tx.currency,
    currency: baseCurrency,
    category: tx.category,
    description: tx.description,
    date: tx.date,
  });

  return {
    period: ranges.period,
    periodLabel: ranges.label,
    targetMonth: ranges.targetMonth,
    currency: baseCurrency,
    netWorth: Math.round(netWorth * 100) / 100,
    liquidCash: Math.round(liquidCash * 100) / 100,
    monthlyIncome: Math.round(monthlyIncome * 100) / 100,
    monthlyExpense: Math.round(monthlyExpense * 100) / 100,
    netSavings: Math.round(netSavings * 100) / 100,
    savingsRate,
    previousPeriod: {
      income: Math.round(prevIncome * 100) / 100,
      expense: Math.round(prevExpense * 100) / 100,
      netSavings: Math.round(prevSavings * 100) / 100,
      savingsRate: prevSavingsRate,
    },
    deltas: {
      incomePct: computePercentDelta(monthlyIncome, prevIncome),
      expensePct: computePercentDelta(monthlyExpense, prevExpense),
      netSavingsPct: computePercentDelta(netSavings, prevSavings),
      netWorthPct: netWorthDeltaPct,
    },
    sparklines,
    healthScore: healthBreakdown.score,
    healthBreakdown,
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
      balance: Math.round(toBase(a.currentBalanceMinor, a.currency) * 100) / 100,
      colorTag: a.colorTag,
    })),
    budgets: budgetSummaries,
    categoryBreakdown,
    monthlyTrends,
    dailyActivity,
    netWorthTimeline: timeline,
    periodTransactions: filterTx.slice(0, 200).map(mapTx),
    recentTransactions: filterTx.slice(0, 12).map(mapTx),
    insights,
    contextualTip,
    alerts,
    dashboardLayout: user?.dashboardLayout ?? null,
  };
}
