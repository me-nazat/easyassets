export interface HealthScoreBreakdown {
  score: number;
  savingsPoints: number;
  budgetPoints: number;
  emergencyPoints: number;
  netWorthPoints: number;
  consistencyPoints: number;
  savingsRate: number;
  budgetAdherence: number;
  netWorthMomentum: number;
  emergencyMonths: number;
  consistency: number;
}

/**
 * Enforces runtime consistency between the gauge headline score and the 5 pillars.
 * Prevents historic gauge=0 vs pillar>0 mismatches.
 */
export function verifyHealthScoreBreakdown(breakdown: HealthScoreBreakdown): {
  score: number;
  pillarSum: number;
  isConsistent: boolean;
} {
  const pillarSum = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        breakdown.savingsPoints +
          breakdown.budgetPoints +
          breakdown.emergencyPoints +
          breakdown.netWorthPoints +
          breakdown.consistencyPoints
      )
    )
  );
  const score = pillarSum;
  return {
    score,
    pillarSum,
    isConsistent: breakdown.score === pillarSum,
  };
}

/**
 * Single source of truth for the 0-100 EasyAssets Financial Health Score.
 * Guarantees that `score === savingsPoints + budgetPoints + emergencyPoints + netWorthPoints + consistencyPoints`.
 */
export function computeHealthScore(input: {
  monthlyIncome: number;
  monthlyExpense: number;
  liquidReserve: number;
  budgetUtilizationRatio: number | null;
  netWorthDeltaPct: number;
  activeDaysInMonth: number;
}): HealthScoreBreakdown {
  const hasAnyActivity =
    input.monthlyIncome > 0 ||
    input.monthlyExpense > 0 ||
    input.liquidReserve > 0 ||
    input.activeDaysInMonth > 0;

  if (!hasAnyActivity) {
    return {
      score: 0,
      savingsPoints: 0,
      budgetPoints: 0,
      emergencyPoints: 0,
      netWorthPoints: 0,
      consistencyPoints: 0,
      savingsRate: 0,
      budgetAdherence: 0,
      netWorthMomentum: 0,
      emergencyMonths: 0,
      consistency: 0,
    };
  }

  const savingsRate =
    input.monthlyIncome > 0
      ? Math.max(0, Math.min(1, (input.monthlyIncome - input.monthlyExpense) / input.monthlyIncome))
      : 0;
  // Full 30 pts reached at >= 30% savings rate
  const savingsPoints = Math.min(30, Math.max(0, Math.round((savingsRate / 0.3) * 30)));

  const effectiveBudgetUtil = input.budgetUtilizationRatio ?? (input.monthlyExpense > 0 ? 0.85 : 0);
  const budgetAdherence =
    input.budgetUtilizationRatio === null && input.monthlyExpense === 0
      ? 0
      : Math.max(0, Math.min(1, 1.15 - effectiveBudgetUtil));
  const budgetPoints = Math.min(25, Math.max(0, Math.round(budgetAdherence * 25)));

  const emergencyMonths =
    input.monthlyExpense > 0
      ? input.liquidReserve / input.monthlyExpense
      : input.liquidReserve > 0
      ? 6
      : 0;
  const emergencyPoints = Math.min(20, Math.max(0, Math.round((emergencyMonths / 6) * 20)));

  const netWorthRatio = Math.max(0, Math.min(1, (input.netWorthDeltaPct + 5) / 15));
  const netWorthPoints = Math.min(15, Math.max(0, Math.round(netWorthRatio * 15)));

  const consistency = Math.min(1, Math.max(0, input.activeDaysInMonth / 18));
  const consistencyPoints = Math.min(10, Math.max(0, Math.round(consistency * 10)));

  const score =
    savingsPoints + budgetPoints + emergencyPoints + netWorthPoints + consistencyPoints;

  return {
    score,
    savingsPoints,
    budgetPoints,
    emergencyPoints,
    netWorthPoints,
    consistencyPoints,
    savingsRate: Math.round(savingsRate * 1000) / 10,
    budgetAdherence: Math.round(budgetAdherence * 100),
    netWorthMomentum: Math.round(input.netWorthDeltaPct * 10) / 10,
    emergencyMonths: Math.round(emergencyMonths * 10) / 10,
    consistency: Math.round(consistency * 100),
  };
}

export function computePercentDelta(current: number, previous: number): number {
  if (Math.abs(previous) < 0.01) {
    if (Math.abs(current) < 0.01) return 0;
    return current > 0 ? 100 : -100;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

export type FireMode = "lean" | "regular" | "fat";

export function calculateFireProjection(input: {
  currentNetWorth: number;
  monthlySavings: number;
  annualReturnPct: number;
  annualSpending: number;
  currentAge: number;
  targetAge: number;
  mode: FireMode;
  swrPct?: number;
}) {
  const multiplier = input.mode === "lean" ? 0.75 : input.mode === "fat" ? 1.5 : 1;
  const adjustedAnnualSpending = Math.max(1, input.annualSpending * multiplier);
  const swr = (input.swrPct ?? 4) / 100;
  const fireNumber = adjustedAnnualSpending / swr;
  const monthlyRate = input.annualReturnPct / 100 / 12;

  const horizonYears = Math.max(5, Math.min(55, input.targetAge - input.currentAge + 10));
  const series: Array<{ age: number; year: number; projected: number; fireTarget: number }> = [];

  let balance = input.currentNetWorth;
  let yearsToFire: number | null = balance >= fireNumber ? 0 : null;

  for (let y = 0; y <= horizonYears; y++) {
    series.push({
      age: input.currentAge + y,
      year: new Date().getFullYear() + y,
      projected: Math.round(balance),
      fireTarget: Math.round(fireNumber),
    });
    if (yearsToFire === null && balance >= fireNumber) {
      yearsToFire = y;
    }
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + input.monthlySavings;
    }
  }

  const targetMonths = Math.max(12, (input.targetAge - input.currentAge) * 12);
  const fvCurrent = input.currentNetWorth * Math.pow(1 + monthlyRate, targetMonths);
  const needed = Math.max(0, fireNumber - fvCurrent);
  const requiredMonthlySavings =
    monthlyRate > 0
      ? (needed * monthlyRate) / (Math.pow(1 + monthlyRate, targetMonths) - 1)
      : needed / targetMonths;

  const swrTable = [3, 3.5, 4, 4.5].map((rate) => ({
    swrPct: rate,
    fireNumber: Math.round(adjustedAnnualSpending / (rate / 100)),
  }));

  return {
    fireNumber: Math.round(fireNumber),
    yearsToFire: yearsToFire ?? horizonYears,
    requiredMonthlySavings: Math.round(Math.max(0, requiredMonthlySavings)),
    swrTable,
    series,
  };
}

export function simulateWhatIfYear(input: {
  baseNetWorth: number;
  monthlyIncome: number;
  monthlyExpense: number;
  incomeDeltaPct: number;
  diningDeltaPct: number;
  transportDeltaPct: number;
  shoppingDeltaPct: number;
  extraMonthlySavings: number;
  oneTimeEvent: number;
}) {
  const baseSurplus = input.monthlyIncome - input.monthlyExpense;
  const adjustedIncome = input.monthlyIncome * (1 + input.incomeDeltaPct / 100);
  const discretionarySlice = input.monthlyExpense * 0.45;
  const fixedSlice = input.monthlyExpense * 0.55;
  const avgDiscretionaryShift =
    (input.diningDeltaPct + input.transportDeltaPct + input.shoppingDeltaPct) / 300;
  const adjustedExpense = fixedSlice + discretionarySlice * (1 + avgDiscretionaryShift);
  const simulatedSurplus = adjustedIncome - adjustedExpense + input.extraMonthlySavings;

  const months = Array.from({ length: 13 }, (_, monthIndex) => {
    const baseline = input.baseNetWorth + baseSurplus * monthIndex;
    const simulated =
      input.baseNetWorth +
      (monthIndex > 0 ? input.oneTimeEvent : 0) +
      simulatedSurplus * monthIndex;
    return {
      month: `M${monthIndex}`,
      baseline: Math.round(baseline),
      simulated: Math.round(simulated),
    };
  });

  return {
    baseSurplus: Math.round(baseSurplus),
    simulatedSurplus: Math.round(simulatedSurplus),
    projected12MDelta: Math.round(months[12].simulated - months[12].baseline),
    months,
  };
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amount: number;
}

export function solveMinimalSettlements(
  balances: Array<{ name: string; netPaid: number }>
): SettlementTransfer[] {
  const debtors = balances
    .filter((b) => b.netPaid < -0.01)
    .map((b) => ({ name: b.name, amt: -b.netPaid }))
    .sort((a, b) => b.amt - a.amt);
  const creditors = balances
    .filter((b) => b.netPaid > 0.01)
    .map((b) => ({ name: b.name, amt: b.netPaid }))
    .sort((a, b) => b.amt - a.amt);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    if (pay > 0.01) {
      transfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(pay * 100) / 100,
      });
    }
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt <= 0.01) i++;
    if (creditors[j].amt <= 0.01) j++;
  }

  return transfers;
}

export function simulateDebtPayoff(
  debts: Array<{ name: string; balance: number; aprPct: number; minPayment: number }>,
  extraMonthly: number,
  strategy: "avalanche" | "snowball"
) {
  const cloned = debts
    .filter((d) => d.balance > 0)
    .map((d) => ({ ...d }));

  if (cloned.length === 0) {
    return { months: 0, totalInterest: 0, schedule: [] as Array<{ month: number; remaining: number }> };
  }

  let month = 0;
  let totalInterest = 0;
  const schedule: Array<{ month: number; remaining: number }> = [];

  while (month < 360 && cloned.some((d) => d.balance > 0.01)) {
    month++;
    cloned.sort((a, b) =>
      strategy === "avalanche" ? b.aprPct - a.aprPct : a.balance - b.balance
    );

    let budget = extraMonthly;
    for (const d of cloned) {
      if (d.balance <= 0) continue;
      const interest = (d.balance * (d.aprPct / 100)) / 12;
      totalInterest += interest;
      d.balance += interest;
      const minPay = Math.min(d.balance, Math.max(1, d.minPayment));
      d.balance -= minPay;
    }

    for (const d of cloned) {
      if (budget <= 0) break;
      if (d.balance <= 0) continue;
      const pay = Math.min(d.balance, budget);
      d.balance -= pay;
      budget -= pay;
    }

    const remaining = cloned.reduce((acc, d) => acc + Math.max(0, d.balance), 0);
    if (month === 1 || month % 3 === 0 || remaining <= 0.01) {
      schedule.push({ month, remaining: Math.round(remaining) });
    }
  }

  return {
    months: month,
    totalInterest: Math.round(totalInterest),
    schedule,
  };
}
