import { formatCurrency } from "@/lib/currency";
import type { HealthScoreBreakdown } from "@/lib/finance-math";

export interface FinancialInsightItem {
  id: "highest_spending_day" | "savings_trajectory" | "budget_pressure";
  title: string;
  headline: string;
  detail: string;
  tone: "emerald" | "amber" | "rose" | "neutral" | "primary";
}

export interface BudgetAlertItem {
  category: string;
  spent: number;
  limit: number;
  utilizationPct: number;
  severity: "critical" | "warning" | "ok";
  message: string;
}

/**
 * Deterministic, contradiction-free financial insight synthesizer.
 * Never asserts judgements when there is no underlying activity.
 */
export function synthesizeFinancialInsights(input: {
  currency: string;
  transactionCount: number;
  income: number;
  expense: number;
  savingsRate: number;
  dailyActivity: ReadonlyArray<{ date: string; earning: number; expense: number }>;
  budgets: ReadonlyArray<{ category: string; limit: number; spent: number }>;
  health: HealthScoreBreakdown;
}): {
  insights: FinancialInsightItem[];
  contextualTip: string;
  alerts: BudgetAlertItem[];
} {
  const { currency, transactionCount, income, expense, savingsRate, dailyActivity, budgets, health } =
    input;

  const alerts: BudgetAlertItem[] = budgets
    .map((b) => {
      const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
      const severity: BudgetAlertItem["severity"] =
        pct >= 100 ? "critical" : pct >= 80 ? "warning" : "ok";
      return {
        category: b.category,
        spent: b.spent,
        limit: b.limit,
        utilizationPct: pct,
        severity,
        message:
          pct >= 100
            ? `${b.category} exceeded cap by ${formatCurrency(b.spent - b.limit, currency)} (${pct}%).`
            : pct >= 80
            ? `${b.category} is at ${pct}% of its ${formatCurrency(b.limit, currency)} limit.`
            : `${b.category} is well within pace (${pct}% used).`,
      };
    })
    .sort((a, b) => b.utilizationPct - a.utilizationPct);

  if (transactionCount === 0 && income === 0 && expense === 0) {
    return {
      insights: [
        {
          id: "highest_spending_day",
          title: "Highest Spending Day",
          headline: "No activity logged",
          detail: "Add transactions in this period to identify peak spending days.",
          tone: "neutral",
        },
        {
          id: "savings_trajectory",
          title: "Savings Trajectory",
          headline: "Awaiting cash flow data",
          detail: "Once earnings and expenses are recorded, your net savings rate will appear here.",
          tone: "neutral",
        },
        {
          id: "budget_pressure",
          title: "Budget Pressure",
          headline: budgets.length ? `${budgets.length} guardrails idle` : "No budgets configured",
          detail: budgets.length
            ? "Configured budgets have zero recorded spend for this period."
            : "Create category budgets to monitor real-time spending pressure.",
          tone: "neutral",
        },
      ],
      contextualTip: "Log your opening inflows and expenses to establish a live Health Score baseline.",
      alerts,
    };
  }

  // 1. Highest Spending Day
  const peakDay = dailyActivity.reduce<{ date: string; expense: number } | null>((best, day) => {
    if (day.expense <= 0) return best;
    if (!best || day.expense > best.expense) {
      return { date: day.date, expense: day.expense };
    }
    return best;
  }, null);

  const highestSpendingInsight: FinancialInsightItem = peakDay
    ? {
        id: "highest_spending_day",
        title: "Highest Spending Day",
        headline: formatCurrency(peakDay.expense, currency),
        detail: `Peak outflow occurred on ${peakDay.date}, representing ${
          expense > 0 ? Math.round((peakDay.expense / expense) * 100) : 0
        }% of period expenses.`,
        tone: expense > income && income > 0 ? "amber" : "primary",
      }
    : {
        id: "highest_spending_day",
        title: "Highest Spending Day",
        headline: "Zero outflows recorded",
        detail: "Only inflows were logged during this period.",
        tone: "emerald",
      };

  // 2. Savings Trajectory
  const net = income - expense;
  let savingsInsight: FinancialInsightItem;
  if (income === 0 && expense > 0) {
    savingsInsight = {
      id: "savings_trajectory",
      title: "Savings Trajectory",
      headline: formatCurrency(-expense, currency, { showSign: true }),
      detail: "Outflows logged without matching income in this window; cash reserve absorbed the spend.",
      tone: "amber",
    };
  } else if (net < 0) {
    savingsInsight = {
      id: "savings_trajectory",
      title: "Savings Trajectory",
      headline: `${formatCurrency(net, currency, { showSign: true })} deficit`,
      detail: `Expenses exceeded inflows by ${formatCurrency(Math.abs(net), currency)} in this period.`,
      tone: "rose",
    };
  } else if (savingsRate >= 25) {
    savingsInsight = {
      id: "savings_trajectory",
      title: "Savings Trajectory",
      headline: `${savingsRate}% saved (${formatCurrency(net, currency)})`,
      detail: "Strong net surplus is actively compounding your emergency runway and net worth.",
      tone: "emerald",
    };
  } else {
    savingsInsight = {
      id: "savings_trajectory",
      title: "Savings Trajectory",
      headline: `${savingsRate}% saved (${formatCurrency(net, currency)})`,
      detail: `Cash flow is positive; trimming discretionary spend would move you toward a 25% surplus target.`,
      tone: "primary",
    };
  }

  // 3. Budget Pressure (explicitly guards against contradicting a cash-flow deficit)
  const overBudgets = alerts.filter((a) => a.severity === "critical");
  const nearBudgets = alerts.filter((a) => a.severity === "warning");
  let budgetInsight: FinancialInsightItem;

  if (budgets.length === 0) {
    budgetInsight = {
      id: "budget_pressure",
      title: "Budget Pressure",
      headline: "No category limits set",
      detail:
        net < 0
          ? "Set monthly category caps to prevent recurring deficits."
          : "Configure category guardrails to track pacing automatically.",
      tone: net < 0 ? "amber" : "neutral",
    };
  } else if (overBudgets.length > 0) {
    budgetInsight = {
      id: "budget_pressure",
      title: "Budget Pressure",
      headline: `${overBudgets.length} ${overBudgets.length === 1 ? "category" : "categories"} over cap`,
      detail: `${overBudgets.map((b) => `${b.category} (${b.utilizationPct}%)`).join(", ")} exceeded budget limits.`,
      tone: "rose",
    };
  } else if (nearBudgets.length > 0) {
    budgetInsight = {
      id: "budget_pressure",
      title: "Budget Pressure",
      headline: `${nearBudgets.length} nearing threshold`,
      detail: `${nearBudgets.map((b) => `${b.category} (${b.utilizationPct}%)`).join(", ")} above 80% utilization.`,
      tone: "amber",
    };
  } else if (net < 0) {
    budgetInsight = {
      id: "budget_pressure",
      title: "Budget Pressure",
      headline: "Tracked caps intact, net negative",
      detail: "Configured category limits are intact, though unbudgeted outflows drove an overall cash deficit.",
      tone: "amber",
    };
  } else {
    budgetInsight = {
      id: "budget_pressure",
      title: "Budget Pressure",
      headline: "All budgets within target",
      detail: `Every configured category sits below 80% utilization alongside a positive cash balance.`,
      tone: "emerald",
    };
  }

  // Pick weakest sub-score for an honest, actionable tip
  const subRatios = [
    { label: "Savings Rate", ratio: health.savingsPoints / 30, tip: "Direct an extra 5% of inflows into savings to lift your Savings sub-score." },
    { label: "Budget Adherence", ratio: health.budgetPoints / 25, tip: "Tighten or rebalance any category nearing its monthly cap." },
    { label: "Emergency Runway", ratio: health.emergencyPoints / 20, tip: "Build liquid cash reserves toward 6 months of core expenses." },
    { label: "Net Worth Momentum", ratio: health.netWorthPoints / 15, tip: "Pay down high-APR liabilities or automate monthly investments." },
    { label: "Tracking Consistency", ratio: health.consistencyPoints / 10, tip: "Log transactions consistently across the month to sharpen forecast accuracy." },
  ].sort((a, b) => a.ratio - b.ratio);

  const contextualTip =
    health.score >= 85
      ? "Portfolio metrics are balanced across savings, budgets, and runway — keep surplus compounding."
      : subRatios[0].tip;

  return {
    insights: [highestSpendingInsight, savingsInsight, budgetInsight],
    contextualTip,
    alerts,
  };
}
