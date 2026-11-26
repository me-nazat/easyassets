import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { BADGE_CATALOG, computeUserTier } from "@/lib/badges";
import { addDaysIso, toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { listAccountsForUser } from "@/repositories/accounts.repo";
import { listToursForUser } from "@/repositories/collaboration.repo";
import {
  listAchievementsForUser,
  listBudgetsForUser,
  listDocumentsForUser,
  listGoalsForUser,
  listRecurringForUser,
  unlockAchievementForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";

export interface HabitStreakSummary {
  key: string;
  title: string;
  description: string;
  streak: number;
  pulsingFlame: boolean;
  days: Array<{ date: string; completed: boolean }>;
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const today = toIsoDate();
    const weekDates = Array.from({ length: 7 }, (_, i) => addDaysIso(today, i - 6));
    const curMonth = toMonthKey();
    const [y, m] = curMonth.split("-").map(Number);

    const [
      unlockedInitial,
      transactions,
      budgets,
      goals,
      recurring,
      docs,
      accounts,
      tours,
    ] = await Promise.all([
      listAchievementsForUser(ctx.user.id),
      listTransactionsForUser(ctx.user.id, { limit: 180 }),
      listBudgetsForUser(ctx.user.id, m, y),
      listGoalsForUser(ctx.user.id),
      listRecurringForUser(ctx.user.id),
      listDocumentsForUser(ctx.user.id),
      listAccountsForUser(ctx.user.id),
      listToursForUser(ctx.user.id),
    ]);

    const txDates = new Set(transactions.map((t) => t.date));
    const earningDates = new Set(
      transactions.filter((t) => t.type === "earning").map((t) => t.date)
    );
    const expenseByDate = new Map<string, number>();
    const spentByCategory = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === "expense") {
        expenseByDate.set(tx.date, (expenseByDate.get(tx.date) ?? 0) + tx.amountMajor);
        if (tx.date.startsWith(curMonth)) {
          spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amountMajor);
        }
      }
    }

    const totalDailyCap =
      budgets.reduce((s, b) => s + b.limitMinor / 100, 0) / 30 || 10000;
    const allUnderBudget =
      budgets.length > 0 &&
      budgets.every((b) => (spentByCategory.get(b.category) ?? 0) <= b.limitMinor / 100);
    const totalLiquidMinor = accounts.reduce((s, a) => s + a.currentBalanceMinor, 0);

    // Opportunistically award verified milestones
    const awards: Array<[string, boolean]> = [
      ["ten_tx", transactions.length >= 10],
      ["budget_master", allUnderBudget],
      ["recurring_guard", recurring.length > 0],
      ["tour_planner", tours.length > 0],
      ["nw_100k", totalLiquidMinor >= 10_000_000],
      ["nw_1m", totalLiquidMinor >= 100_000_000],
      ["nw_25l", totalLiquidMinor >= 250_000_000],
    ];
    for (const [key, eligible] of awards) {
      if (eligible && !unlockedInitial.some((u) => u.badgeKey === key)) {
        await unlockAchievementForUser(ctx.user.id, key);
      }
    }

    const computeStreak = (pred: (date: string) => boolean) => {
      let streak = 0;
      for (let i = 0; i < 30; i++) {
        const d = addDaysIso(today, -i);
        if (pred(d)) streak++;
        else if (i > 0) break;
      }
      return streak;
    };

    const ledgerStreak = computeStreak((d) => txDates.has(d));
    if (ledgerStreak >= 7 && !unlockedInitial.some((u) => u.badgeKey === "savings_streak_7")) {
      await unlockAchievementForUser(ctx.user.id, "savings_streak_7");
    }

    const finalUnlocked = await listAchievementsForUser(ctx.user.id);
    const unlockedMap = new Map(finalUnlocked.map((u) => [u.badgeKey, u.unlockedAt]));

    const buildHabit = (
      key: string,
      title: string,
      description: string,
      checkDay: (d: string) => boolean,
      explicitStreak?: number
    ): HabitStreakSummary => {
      const days = weekDates.map((d) => ({ date: d, completed: checkDay(d) }));
      const streak = explicitStreak ?? computeStreak(checkDay);
      return {
        key,
        title,
        description,
        streak,
        pulsingFlame: streak >= 7,
        days,
      };
    };

    const habits: HabitStreakSummary[] = [
      buildHabit(
        "daily_ledger",
        "Daily Ledger Capture",
        "Record or verify daily cash movements consistently.",
        (d) => txDates.has(d),
        ledgerStreak
      ),
      buildHabit(
        "burn_discipline",
        "Daily Spend Cap Discipline",
        "Keep daily outflows under your daily budget ceiling.",
        (d) => (expenseByDate.get(d) ?? 0) <= totalDailyCap
      ),
      buildHabit(
        "budget_hygiene",
        "Zero Budget Overruns",
        "Maintain category spending inside active guardrails.",
        () => (budgets.length > 0 ? allUnderBudget : true),
        allUnderBudget ? 7 : Math.min(3, budgets.length)
      ),
      buildHabit(
        "reserve_growth",
        "Savings & Goal Momentum",
        "Grow goal reserves or positive inflow days.",
        (d) => earningDates.has(d) || goals.some((g) => g.savedMinor > 0),
        goals.some((g) => g.savedMinor > 0) ? 7 : 0
      ),
      buildHabit(
        "vault_security",
        "Vault & Security Hygiene",
        "Active multi-factor protection and archived receipts.",
        () => ctx.user.totpEnabled === 1 || docs.length > 0,
        ctx.user.totpEnabled === 1 ? 7 : docs.length > 0 ? 4 : 1
      ),
    ];

    return apiSuccess({
      tier: computeUserTier(finalUnlocked.length),
      unlockedCount: finalUnlocked.length,
      totalCount: BADGE_CATALOG.length,
      badges: BADGE_CATALOG.map((b) => ({
        ...b,
        unlocked: unlockedMap.has(b.key),
        unlockedAt: unlockedMap.get(b.key) ?? null,
      })),
      habits,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
