import { assignCategoryColorSlots, hashCategorySlot } from "@/lib/design-tokens";
import { shiftMonthKey, toMonthKey } from "@/lib/dateUtils";
import { simulateDebtPayoff, verifyHealthScoreBreakdown, type HealthScoreBreakdown } from "@/lib/finance-math";
import type { DashboardSummary } from "@/lib/types";

export interface SankeyMergedItem {
  label: string;
  value: number;
  sharePct: number;
}

export interface SankeyNode {
  id: string;
  label: string;
  subtitle?: string;
  column: 0 | 1 | 2;
  value: number;
  sharePct: number;
  colorSlot?: number;
  tone: "emerald" | "primary" | "rose" | "amber" | "palette";
  mergedBreakdown?: SankeyMergedItem[];
}

export interface SankeyLink {
  id: string;
  source: string;
  target: string;
  value: number;
  sharePct: number;
  colorSlot?: number;
  tone: "emerald" | "primary" | "rose" | "amber" | "palette";
  mergedBreakdown?: SankeyMergedItem[];
}

export interface CashFlowSankeyData {
  isEmpty: boolean;
  collapsedSingleSource: boolean;
  totalFlow: number;
  reconciliation: {
    totalInflows: number;
    reserveDraw: number;
    totalOutflows: number;
    netSavings: number;
    isBalanced: boolean;
  };
  nodes: SankeyNode[];
  links: SankeyLink[];
  summaryText: string;
}

/**
 * Derives a Cash-Flow Sankey directly from DashboardSummary payloads:
 * - Multiple income sources (>=2): Col 0 Sources -> Col 1 Clearing Pool -> Col 2 Categories + Savings
 * - Single income source (=1, no drawdown): Collapses left half into Col 0 "Income" -> Col 1 Categories + Savings
 * - Merges <1% micro-flows & overflow categories into "Other" with constituent tooltip details
 * - Enforces conservation invariant: totalInflows + reserveDraw === totalOutflows + netSavings
 */
export function deriveCashFlowSankeyData(summary: DashboardSummary | null | undefined): CashFlowSankeyData {
  if (!summary) {
    return {
      isEmpty: true,
      collapsedSingleSource: false,
      totalFlow: 0,
      reconciliation: {
        totalInflows: 0,
        reserveDraw: 0,
        totalOutflows: 0,
        netSavings: 0,
        isBalanced: true,
      },
      nodes: [],
      links: [],
      summaryText: "No cash flow data available.",
    };
  }

  const incomeBySource = new Map<string, number>();
  for (const tx of summary.periodTransactions) {
    if (tx.type !== "earning" || tx.amount <= 0) continue;
    const key = tx.category || "Income";
    incomeBySource.set(key, (incomeBySource.get(key) ?? 0) + tx.amount);
  }

  let incomeEntries = [...incomeBySource.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const trackedIncomeSum = incomeEntries.reduce((s, [, v]) => s + v, 0);
  if (summary.monthlyIncome > 0 && (incomeEntries.length === 0 || summary.monthlyIncome > trackedIncomeSum * 1.05)) {
    const remainder = Math.max(0, summary.monthlyIncome - trackedIncomeSum);
    if (incomeEntries.length === 0) {
      incomeEntries = [["Period Income", summary.monthlyIncome]];
    } else if (remainder > 1) {
      incomeEntries.push(["Other Inflows", Math.round(remainder)]);
    }
  }

  const rawCategories = [...summary.categoryBreakdown]
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const rawIncomeRounded = Math.round(
    Math.max(summary.monthlyIncome, incomeEntries.reduce((s, [, v]) => s + v, 0))
  );
  const rawExpenseRounded = Math.round(
    Math.max(summary.monthlyExpense, rawCategories.reduce((s, c) => s + c.amount, 0))
  );

  if (rawIncomeRounded <= 0 && rawExpenseRounded <= 0) {
    return {
      isEmpty: true,
      collapsedSingleSource: false,
      totalFlow: 0,
      reconciliation: {
        totalInflows: 0,
        reserveDraw: 0,
        totalOutflows: 0,
        netSavings: 0,
        isBalanced: true,
      },
      nodes: [],
      links: [],
      summaryText: "No cash flow recorded yet for this period.",
    };
  }

  const totalFlow = Math.max(rawIncomeRounded, rawExpenseRounded);
  const retained = Math.max(0, rawIncomeRounded - rawExpenseRounded);
  const deficit = Math.max(0, rawExpenseRounded - rawIncomeRounded);

  if (deficit > 0) {
    incomeEntries.push(["Reserve Drawdown", deficit]);
  }

  const scaledIncomes = incomeEntries.map(([label, val]) => ({
    label,
    value: Math.round(val),
  }));
  const incomeRoundedSum = scaledIncomes.reduce((s, e) => s + e.value, 0);
  if (scaledIncomes.length > 0 && incomeRoundedSum !== totalFlow) {
    scaledIncomes[scaledIncomes.length - 1].value = Math.max(
      0,
      scaledIncomes[scaledIncomes.length - 1].value + (totalFlow - incomeRoundedSum)
    );
  }

  // Merge < 1% micro-flows AND overflow categories (> top 5) into "Other" with constituent breakdown
  const primaryCategories: typeof rawCategories = [];
  const mergedItems: SankeyMergedItem[] = [];

  rawCategories.forEach((cat) => {
    const ratio = totalFlow > 0 ? cat.amount / totalFlow : 0;
    const isMicro = ratio < 0.01;
    if (!isMicro && primaryCategories.length < 5) {
      primaryCategories.push(cat);
    } else {
      mergedItems.push({
        label: cat.category,
        value: Math.round(cat.amount),
        sharePct: totalFlow > 0 ? Math.round((cat.amount / totalFlow) * 1000) / 10 : 0,
      });
    }
  });

  const categorizedRounded =
    primaryCategories.reduce((s, c) => s + Math.round(c.amount), 0) +
    mergedItems.reduce((s, m) => s + m.value, 0);
  const uncategorizedDelta = rawExpenseRounded - categorizedRounded;
  if (uncategorizedDelta > 1) {
    mergedItems.push({
      label: "Uncategorized",
      value: uncategorizedDelta,
      sharePct: totalFlow > 0 ? Math.round((uncategorizedDelta / totalFlow) * 1000) / 10 : 0,
    });
  }

  const colOutCategories: Array<{
    category: string;
    amount: number;
    mergedBreakdown?: SankeyMergedItem[];
  }> = primaryCategories.map((c) => ({
    category: c.category,
    amount: Math.round(c.amount),
  }));

  const mergedSum = mergedItems.reduce((s, m) => s + m.value, 0);
  if (mergedSum > 0) {
    colOutCategories.push({
      category: "Other",
      amount: mergedSum,
      mergedBreakdown: mergedItems,
    });
  } else if (colOutCategories.length === 0 && rawExpenseRounded > 0) {
    colOutCategories.push({ category: "Expenses", amount: rawExpenseRounded });
  }

  const outflowRoundedSum = colOutCategories.reduce((s, c) => s + c.amount, 0);
  const expectedOutflow = totalFlow - retained;
  if (colOutCategories.length > 0 && outflowRoundedSum !== expectedOutflow) {
    const lastIdx = colOutCategories.length - 1;
    colOutCategories[lastIdx].amount = Math.max(
      0,
      colOutCategories[lastIdx].amount + (expectedOutflow - outflowRoundedSum)
    );
  }

  const collapsedSingleSource = scaledIncomes.length === 1 && deficit === 0;
  const colorMap = assignCategoryColorSlots(colOutCategories.map((c) => c.category));

  const nodes: SankeyNode[] = [];
  const links: SankeyLink[] = [];

  if (collapsedSingleSource) {
    const [onlyIncome] = scaledIncomes;
    const srcId = "src:Income";
    const sourceSubtitle =
      onlyIncome.label !== "Income" && onlyIncome.label !== "Period Income"
        ? onlyIncome.label
        : undefined;

    nodes.push({
      id: srcId,
      label: "Income",
      subtitle: sourceSubtitle,
      column: 0,
      value: onlyIncome.value,
      sharePct: 100,
      tone: "emerald",
    });

    colOutCategories.forEach((cat) => {
      const id = `dst:${cat.category}`;
      const slot = colorMap.get(cat.category) ?? hashCategorySlot(cat.category);
      const sharePct = totalFlow > 0 ? Math.round((cat.amount / totalFlow) * 1000) / 10 : 0;
      nodes.push({
        id,
        label: cat.category,
        column: 1,
        value: cat.amount,
        sharePct,
        colorSlot: slot,
        tone: "palette",
        mergedBreakdown: cat.mergedBreakdown,
      });
      links.push({
        id: `${srcId}->${id}`,
        source: srcId,
        target: id,
        value: cat.amount,
        sharePct,
        colorSlot: slot,
        tone: "palette",
        mergedBreakdown: cat.mergedBreakdown,
      });
    });

    if (retained > 0) {
      const id = "dst:Retained Savings";
      const sharePct = totalFlow > 0 ? Math.round((retained / totalFlow) * 1000) / 10 : 0;
      nodes.push({
        id,
        label: "Savings & Reserve",
        column: 1,
        value: retained,
        sharePct,
        tone: "emerald",
      });
      links.push({
        id: `${srcId}->${id}`,
        source: srcId,
        target: id,
        value: retained,
        sharePct,
        tone: "emerald",
      });
    }
  } else {
    // Col 0: Income sources
    scaledIncomes.forEach(({ label, value }) => {
      const id = `src:${label}`;
      const isDrawdown = label === "Reserve Drawdown";
      const sharePct = totalFlow > 0 ? Math.round((value / totalFlow) * 1000) / 10 : 0;
      nodes.push({
        id,
        label,
        column: 0,
        value,
        sharePct,
        tone: isDrawdown ? "amber" : "emerald",
      });
      links.push({
        id: `${id}->hub:cashflow`,
        source: id,
        target: "hub:cashflow",
        value,
        sharePct,
        tone: isDrawdown ? "amber" : "emerald",
      });
    });

    // Col 1: Liquidity Clearing Hub
    nodes.push({
      id: "hub:cashflow",
      label: "Period Pool",
      column: 1,
      value: totalFlow,
      sharePct: 100,
      tone: "primary",
    });

    // Col 2: Outflow categories + Retained Savings node
    colOutCategories.forEach((cat) => {
      const id = `dst:${cat.category}`;
      const slot = colorMap.get(cat.category) ?? hashCategorySlot(cat.category);
      const sharePct = totalFlow > 0 ? Math.round((cat.amount / totalFlow) * 1000) / 10 : 0;
      nodes.push({
        id,
        label: cat.category,
        column: 2,
        value: cat.amount,
        sharePct,
        colorSlot: slot,
        tone: "palette",
        mergedBreakdown: cat.mergedBreakdown,
      });
      links.push({
        id: `hub:cashflow->${id}`,
        source: "hub:cashflow",
        target: id,
        value: cat.amount,
        sharePct,
        colorSlot: slot,
        tone: "palette",
        mergedBreakdown: cat.mergedBreakdown,
      });
    });

    if (retained > 0) {
      const id = "dst:Retained Savings";
      const sharePct = totalFlow > 0 ? Math.round((retained / totalFlow) * 1000) / 10 : 0;
      nodes.push({
        id,
        label: "Savings & Reserve",
        column: 2,
        value: retained,
        sharePct,
        tone: "emerald",
      });
      links.push({
        id: `hub:cashflow->${id}`,
        source: "hub:cashflow",
        target: id,
        value: retained,
        sharePct,
        tone: "emerald",
      });
    }
  }

  const totalOutflowsActual = colOutCategories.reduce((s, c) => s + c.amount, 0);
  const totalInflowsActual = rawIncomeRounded;
  const isBalanced = totalInflowsActual + deficit === totalOutflowsActual + retained;

  const topCat = colOutCategories[0];
  const summaryText = topCat
    ? `Cash flow of ${totalFlow} split across ${colOutCategories.length} categories; top spend ${topCat.category} (${Math.round((topCat.amount / Math.max(1, totalFlow)) * 100)}%) and ${retained > 0 ? `${Math.round((retained / totalFlow) * 100)}% saved` : "zero net savings"}.`
    : "Cash flow distribution diagram.";

  return {
    isEmpty: false,
    collapsedSingleSource,
    totalFlow,
    reconciliation: {
      totalInflows: totalInflowsActual,
      reserveDraw: deficit,
      totalOutflows: totalOutflowsActual,
      netSavings: retained,
      isBalanced,
    },
    nodes,
    links,
    summaryText,
  };
}

export interface WaterfallStep {
  id: string;
  label: string;
  delta: number;
  baselineStart: number;
  baselineEnd: number;
  pctOfIncome: number;
  kind: "income" | "step" | "overspent" | "net";
  colorSlot?: number;
}

export function deriveBudgetWaterfallData(options: {
  monthlyIncome: number;
  budgets: ReadonlyArray<{ category: string; limit: number; spent: number }>;
}): { steps: WaterfallStep[]; isEmpty: boolean; totalIncome: number; netRemaining: number } {
  const activeBudgets = options.budgets.filter((b) => b.limit > 0 || b.spent > 0);
  const totalCap = activeBudgets.reduce((s, b) => s + b.limit, 0);
  const startPool = options.monthlyIncome > 0 ? options.monthlyIncome : totalCap;

  if (startPool <= 0 || activeBudgets.length === 0) {
    return { steps: [], isEmpty: true, totalIncome: 0, netRemaining: 0 };
  }

  const sortedAll = [...activeBudgets].sort((a, b) => b.spent - a.spent);
  const ordered = sortedAll.slice(0, 6);
  const colorMap = assignCategoryColorSlots(ordered.map((b) => b.category));

  const pctOf = (amt: number) => Math.round((Math.abs(amt) / Math.max(1, startPool)) * 1000) / 10;

  const steps: WaterfallStep[] = [
    {
      id: "start",
      label: options.monthlyIncome > 0 ? "Income" : "Budget Pool",
      delta: startPool,
      baselineStart: 0,
      baselineEnd: startPool,
      pctOfIncome: 100,
      kind: "income",
    },
  ];

  let running = startPool;
  for (const b of ordered) {
    const prev = running;
    running = running - b.spent;
    const isOver = b.limit > 0 && b.spent > b.limit;
    steps.push({
      id: `cat-${b.category}`,
      label: b.category,
      delta: -b.spent,
      baselineStart: prev,
      baselineEnd: running,
      pctOfIncome: pctOf(b.spent),
      kind: isOver ? "overspent" : "step",
      colorSlot: colorMap.get(b.category) ?? hashCategorySlot(b.category),
    });
  }

  const unshown = sortedAll.slice(6);
  const unshownSpent = unshown.reduce((s, b) => s + b.spent, 0);
  if (unshownSpent > 0) {
    const prev = running;
    running = running - unshownSpent;
    steps.push({
      id: "cat-other",
      label: "Other",
      delta: -unshownSpent,
      baselineStart: prev,
      baselineEnd: running,
      pctOfIncome: pctOf(unshownSpent),
      kind: "step",
    });
  }

  steps.push({
    id: "net",
    label: running >= 0 ? "Remaining" : "Shortfall",
    delta: running,
    baselineStart: 0,
    baselineEnd: running,
    pctOfIncome: pctOf(running),
    kind: running >= 0 ? "net" : "overspent",
  });

  return {
    steps,
    isEmpty: false,
    totalIncome: Math.round(startPool),
    netRemaining: Math.round(running),
  };
}

export interface DebtTimelineSeriesPoint {
  month: number;
  label: string;
  avalancheRemaining: number;
  snowballRemaining: number;
  activeRemaining: number;
  monthsRemaining: number;
  perDebt: Record<string, number>;
  paidOffNames: string[];
}

export function deriveDebtComparisonData(
  debts: ReadonlyArray<{ name: string; balance: number; aprPct: number; minimumPayment: number }>,
  extraMonthly: number,
  activeStrategy: "avalanche" | "snowball"
): {
  isEmpty: boolean;
  series: DebtTimelineSeriesPoint[];
  avalancheMonths: number;
  snowballMonths: number;
  interestSaved: number;
  interestSavedVsMinimum: number;
  minimumOnlyInterest: number;
  debtFreeDateLabel: string;
  debtNames: string[];
  milestones: Array<{ name: string; month: number }>;
} {
  const valid = debts.filter((d) => d.balance > 0);
  if (valid.length === 0) {
    return {
      isEmpty: true,
      series: [],
      avalancheMonths: 0,
      snowballMonths: 0,
      interestSaved: 0,
      interestSavedVsMinimum: 0,
      minimumOnlyInterest: 0,
      debtFreeDateLabel: "Debt-free",
      debtNames: [],
      milestones: [],
    };
  }

  const normalized = valid.map((d) => ({
    name: d.name,
    balance: d.balance,
    aprPct: d.aprPct,
    minPayment: d.minimumPayment,
  }));

  const av = simulateDebtPayoff(normalized, extraMonthly, "avalanche");
  const sn = simulateDebtPayoff(normalized, extraMonthly, "snowball");
  const minBaseline = simulateDebtPayoff(normalized, 0, activeStrategy);
  const activeResult = activeStrategy === "avalanche" ? av : sn;

  const targetMonthKey = shiftMonthKey(toMonthKey(), activeResult.months);
  const debtFreeDateLabel = new Date(`${targetMonthKey}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  // Also simulate per-debt running schedule for active strategy cleanly
  const perDebtClone = normalized.map((d) => ({ ...d }));
  const maxMonths = Math.max(av.months, sn.months, 1);
  const perDebtByMonth = new Map<number, Record<string, number>>();
  const milestones: Array<{ name: string; month: number }> = [];
  const cleared = new Set<string>();

  const m0: Record<string, number> = {};
  for (const d of perDebtClone) m0[d.name] = Math.round(d.balance);
  perDebtByMonth.set(0, m0);

  let m = 0;
  while (m < maxMonths && perDebtClone.some((d) => d.balance > 0.01)) {
    m++;
    perDebtClone.sort((a, b) =>
      activeStrategy === "avalanche" ? b.aprPct - a.aprPct : a.balance - b.balance
    );
    let extra = extraMonthly;
    for (const d of perDebtClone) {
      if (d.balance <= 0) continue;
      d.balance += (d.balance * (d.aprPct / 100)) / 12;
      d.balance -= Math.min(d.balance, Math.max(1, d.minPayment));
    }
    for (const d of perDebtClone) {
      if (extra <= 0 || d.balance <= 0) continue;
      const pay = Math.min(d.balance, extra);
      d.balance -= pay;
      extra -= pay;
    }
    const snap: Record<string, number> = {};
    for (const d of perDebtClone) {
      const rem = Math.max(0, Math.round(d.balance));
      snap[d.name] = rem;
      if (rem <= 0 && !cleared.has(d.name)) {
        cleared.add(d.name);
        milestones.push({ name: d.name, month: m });
      }
    }
    perDebtByMonth.set(m, snap);
  }

  const avMap = new Map(av.schedule.map((p) => [p.month, p.remaining]));
  const snMap = new Map(sn.schedule.map((p) => [p.month, p.remaining]));
  const totalStart = Math.round(valid.reduce((s, d) => s + d.balance, 0));

  const sampleMonths = Array.from(
    new Set([0, ...av.schedule.map((s) => s.month), ...sn.schedule.map((s) => s.month)])
  ).sort((a, b) => a - b);

  let lastAv = totalStart;
  let lastSn = totalStart;
  const series: DebtTimelineSeriesPoint[] = sampleMonths.map((month) => {
    if (month > av.months) lastAv = 0;
    else if (avMap.has(month)) lastAv = avMap.get(month)!;
    if (month > sn.months) lastSn = 0;
    else if (snMap.has(month)) lastSn = snMap.get(month)!;

    const perDebt = perDebtByMonth.get(month) ?? (month >= maxMonths ? {} : perDebtByMonth.get(m) ?? {});
    const paidOffNames = milestones.filter((ms) => ms.month === month).map((ms) => ms.name);
    return {
      month,
      label: month === 0 ? "Now" : `M${month}`,
      avalancheRemaining: lastAv,
      snowballRemaining: lastSn,
      activeRemaining: activeStrategy === "avalanche" ? lastAv : lastSn,
      monthsRemaining: Math.max(0, activeResult.months - month),
      perDebt,
      paidOffNames,
    };
  });

  return {
    isEmpty: false,
    series,
    avalancheMonths: av.months,
    snowballMonths: sn.months,
    interestSaved: Math.max(0, sn.totalInterest - av.totalInterest),
    interestSavedVsMinimum: Math.max(0, Math.round(minBaseline.totalInterest - activeResult.totalInterest)),
    minimumOnlyInterest: Math.round(minBaseline.totalInterest),
    debtFreeDateLabel,
    debtNames: valid.map((d) => d.name),
    milestones,
  };
}

export interface HealthRadarPillar {
  key: string;
  label: string;
  score: number;
  max: number;
  normalizedPct: number;
  metricLabel: string;
  description: string;
}

export function deriveHealthRadarPillars(breakdown: HealthScoreBreakdown): {
  totalScore: number;
  pillars: HealthRadarPillar[];
} {
  const verified = verifyHealthScoreBreakdown(breakdown);
  const pillars: HealthRadarPillar[] = [
    {
      key: "savings",
      label: "Savings",
      score: breakdown.savingsPoints,
      max: 30,
      normalizedPct: Math.round((breakdown.savingsPoints / 30) * 100),
      metricLabel: `${breakdown.savingsRate}% rate`,
      description: "Share of period income retained after expenses (full 30 pts at >=30% saved).",
    },
    {
      key: "budget",
      label: "Budget Fit",
      score: breakdown.budgetPoints,
      max: 25,
      normalizedPct: Math.round((breakdown.budgetPoints / 25) * 100),
      metricLabel: `${breakdown.budgetAdherence}% fit`,
      description: "How closely actual category outlays stay inside configured budget guardrails.",
    },
    {
      key: "runway",
      label: "Runway",
      score: breakdown.emergencyPoints,
      max: 20,
      normalizedPct: Math.round((breakdown.emergencyPoints / 20) * 100),
      metricLabel: `${breakdown.emergencyMonths} mo`,
      description: "Months of recurring living costs covered by current liquid cash reserves.",
    },
    {
      key: "networth",
      label: "NW Trend",
      score: breakdown.netWorthPoints,
      max: 15,
      normalizedPct: Math.round((breakdown.netWorthPoints / 15) * 100),
      metricLabel: `${breakdown.netWorthMomentum >= 0 ? "+" : ""}${breakdown.netWorthMomentum}%`,
      description: "Month-over-month net worth trajectory across assets minus liabilities.",
    },
    {
      key: "consistency",
      label: "Consistency",
      score: breakdown.consistencyPoints,
      max: 10,
      normalizedPct: Math.round((breakdown.consistencyPoints / 10) * 100),
      metricLabel: `${breakdown.consistency}%`,
      description: "Ledger logging regularity across active days in the selected window.",
    },
  ];
  return {
    totalScore: verified.score,
    pillars,
  };
}

/**
 * Resamples any sparkline array (>= 2 points) to an exact 24-point series via linear interpolation
 * so StatCard sparklines always display a fine-grained 24-point micro area curve.
 */
export function derive24PointSparkline(values: ReadonlyArray<number>): number[] {
  const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (clean.length < 2) return [];
  if (clean.length === 24) return [...clean];

  const targetCount = 24;
  const result: number[] = [];
  for (let i = 0; i < targetCount; i++) {
    const pos = (i / (targetCount - 1)) * (clean.length - 1);
    const low = Math.floor(pos);
    const high = Math.min(clean.length - 1, Math.ceil(pos));
    const frac = pos - low;
    const interpolated = clean[low] * (1 - frac) + clean[high] * frac;
    result.push(Math.round(interpolated * 100) / 100);
  }
  return result;
}
