import { listAccountsForUser } from "@/repositories/accounts.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";
import {
  listBudgetsForUser,
  listGoalsForUser,
  listNetWorthForUser,
  listRecurringForUser,
} from "@/repositories/planning.repo";
import { findUserById } from "@/repositories/users.repo";
import { convertCurrencyAmount, formatCurrency } from "@/lib/currency";
import { toMonthKey } from "@/lib/dateUtils";
import { calculateFireProjection, computeHealthScore } from "@/lib/finance-math";
import { getUsdExchangeRates } from "@/lib/rates";

/**
 * Builds a structured narrative memory & behaviour profile for the EasyAssets AI Coach,
 * covering cash flow, category mix, budget pressure, net worth, goals, recurring bills,
 * FIRE trajectory, composite Health Score, base currency, and notification preferences.
 */
export async function buildFinancialContextSummary(
  userId: number,
  currency: string
): Promise<string> {
  const monthKey = toMonthKey();
  const [yearStr, monthStr] = monthKey.split("-");
  const [{ rates }, user, accounts, txs, budgets, goals, nw, recurring] = await Promise.all([
    getUsdExchangeRates(),
    findUserById(userId),
    listAccountsForUser(userId),
    listTransactionsForUser(userId, { limit: 300 }),
    listBudgetsForUser(userId, Number(monthStr), Number(yearStr)),
    listGoalsForUser(userId),
    listNetWorthForUser(userId),
    listRecurringForUser(userId),
  ]);

  const toBase = (major: number, txCur: string) =>
    convertCurrencyAmount(major, txCur, currency, rates);

  const monthTxs = txs.filter((t) => t.date.startsWith(monthKey));
  const income = monthTxs
    .filter((t) => t.type === "earning")
    .reduce((sum, t) => sum + toBase(t.amountMajor, t.currency), 0);
  const expense = monthTxs
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + toBase(t.amountMajor, t.currency), 0);
  const net = income - expense;
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 1000) / 10 : 0;

  const accountCash = accounts.reduce(
    (sum, a) => sum + toBase(a.currentBalanceMinor / 100, a.currency),
    0
  );
  const netWorthExtra = nw
    .filter((i) => i.kind !== "snapshot")
    .reduce(
      (sum, item) =>
        sum +
        (item.kind === "liability"
          ? -toBase(item.amountMinor / 100, item.currency)
          : toBase(item.amountMinor / 100, item.currency)),
      0
    );
  const netWorth = accountCash + netWorthExtra;

  const byCat = new Map<string, number>();
  for (const t of monthTxs) {
    if (t.type === "expense") {
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + toBase(t.amountMajor, t.currency));
    }
  }
  const topCats = [...byCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([c, amt]) => `${c} (${formatCurrency(amt, currency)})`)
    .join(", ");

  const budgetPressure = budgets
    .map((b) => {
      const lim = toBase(b.limitMinor / 100, b.currency);
      const spent = byCat.get(b.category) ?? 0;
      const pct = lim > 0 ? Math.round((spent / lim) * 100) : 0;
      return `${b.category}: ${pct}% (${formatCurrency(spent, currency)} / ${formatCurrency(lim, currency)})`;
    })
    .join("; ");

  const totalBudgetLimit = budgets.reduce((s, b) => s + toBase(b.limitMinor / 100, b.currency), 0);
  const totalBudgetSpent = budgets.reduce((s, b) => s + (byCat.get(b.category) ?? 0), 0);
  const health = computeHealthScore({
    monthlyIncome: income,
    monthlyExpense: expense,
    liquidReserve: Math.max(0, accountCash),
    budgetUtilizationRatio: totalBudgetLimit > 0 ? totalBudgetSpent / totalBudgetLimit : null,
    netWorthDeltaPct: net >= 0 ? 4 : -2,
    activeDaysInMonth: new Set(monthTxs.map((t) => t.date)).size,
  });

  const goalSummary = goals
    .slice(0, 4)
    .map((g) => {
      const saved = toBase(g.savedMinor / 100, g.currency);
      const target = toBase(g.targetMinor / 100, g.currency);
      const pct = target > 0 ? Math.round((saved / target) * 100) : 0;
      return `${g.name}: ${pct}% (${formatCurrency(saved, currency)} / ${formatCurrency(target, currency)})`;
    })
    .join("; ");

  const activeRecurring = recurring.filter((r) => r.active === 1);
  const monthlyCommitments = activeRecurring
    .filter((r) => r.type === "expense")
    .reduce((sum, r) => {
      const mult = r.frequency === "weekly" ? 4.33 : r.frequency === "yearly" ? 1 / 12 : 1;
      return sum + toBase(r.amountMinor / 100, r.currency) * mult;
    }, 0);

  const fire = calculateFireProjection({
    currentNetWorth: Math.max(0, netWorth),
    monthlySavings: Math.max(0, net),
    annualReturnPct: 8,
    annualSpending: Math.max(120000, expense * 12),
    currentAge: 30,
    targetAge: 50,
    mode: "regular",
  });

  return [
    `Member Profile: ${user?.name ?? "EasyAssets User"} | Base Currency: ${currency} | Locale: ${user?.locale ?? "en"}`,
    `Notification Preferences: budget alerts ${user?.notifyBudget ? "enabled" : "muted"}, overspend warnings ${user?.notifyOverspend ? "enabled" : "muted"}.`,
    `Current Month (${monthKey}) Behaviour: Earned ${formatCurrency(income, currency)}, spent ${formatCurrency(expense, currency)}, net surplus ${formatCurrency(net, currency)} (${savingsRate}% savings rate).`,
    `Spending Footprint: ${topCats || "No categorized expenses logged yet."}`,
    `Budget Guardrails: ${budgetPressure || "No category budgets set for this month."}`,
    `Balance Sheet: Liquid cash ${formatCurrency(accountCash, currency)} across ${accounts.length} accounts; Total Net Worth ${formatCurrency(netWorth, currency)}.`,
    `Savings Goals: ${goalSummary || "No active goals."}`,
    `Recurring Commitments: ${activeRecurring.length} active schedules totaling ~${formatCurrency(monthlyCommitments, currency)}/mo.`,
    `FIRE Projection (Regular 4% SWR): Target ${formatCurrency(fire.fireNumber, currency)}, estimated ${fire.yearsToFire} years at current surplus.`,
    `Financial Health Score: ${health.score}/100 (Savings ${health.savingsPoints}/30, Budget ${health.budgetPoints}/25, Runway ${health.emergencyPoints}/20, Momentum ${health.netWorthPoints}/15, Consistency ${health.consistencyPoints}/10).`,
  ].join("\n");
}
