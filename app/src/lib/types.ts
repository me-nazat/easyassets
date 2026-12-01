import type { HealthScoreBreakdown } from "@/lib/finance-math";
import type { BudgetAlertItem, FinancialInsightItem } from "@/lib/insights-engine";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  currency: string;
  locale: "en" | "bn";
  theme: "dark" | "light";
  privacyMode: boolean;
  notifyBudget: boolean;
  notifyOverspend: boolean;
  totpEnabled: boolean;
  benchmarkOptIn: boolean;
  demographicAgeTier: string | null;
  demographicRegion: string | null;
  dashboardLayout: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  period: string;
  periodLabel: string;
  targetMonth: string;
  currency: string;
  netWorth: number;
  liquidCash: number;
  monthlyIncome: number;
  monthlyExpense: number;
  netSavings: number;
  savingsRate: number;
  previousPeriod: {
    income: number;
    expense: number;
    netSavings: number;
    savingsRate: number;
  };
  deltas: {
    incomePct: number;
    expensePct: number;
    netSavingsPct: number;
    netWorthPct: number;
  };
  sparklines: {
    netWorth: number[];
    liquidCash: number[];
    income: number[];
    expense: number[];
    netSavings: number[];
  };
  healthScore: number;
  healthBreakdown: HealthScoreBreakdown;
  accounts: Array<{
    id: number;
    name: string;
    type: string;
    currency: string;
    balance: number;
    colorTag: string;
  }>;
  budgets: Array<{
    id: number;
    category: string;
    limit: number;
    spent: number;
    currency: string;
  }>;
  categoryBreakdown: Array<{
    category: string;
    amount: number;
    prevAmount?: number;
    share: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    monthKey: string;
    income: number;
    expense: number;
    net: number;
  }>;
  dailyActivity: Array<{
    date: string;
    earning: number;
    expense: number;
  }>;
  netWorthTimeline: Array<{
    month: string;
    monthKey?: string;
    actual: number | null;
    projected: number | null;
  }>;
  periodTransactions: Array<{
    id: number;
    type: "expense" | "earning" | "transfer";
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    currency: string;
    category: string;
    description: string;
    date: string;
  }>;
  recentTransactions: Array<{
    id: number;
    type: "expense" | "earning" | "transfer";
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    currency: string;
    category: string;
    description: string;
    date: string;
  }>;
  insights: FinancialInsightItem[];
  contextualTip: string;
  alerts: BudgetAlertItem[];
  dashboardLayout: string | null;
}
