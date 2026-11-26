import {
  createNotificationForUser,
  listBudgetsForUser,
  listNotificationsForUser,
  listRecurringForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";
import { toIsoDate, toMonthKey } from "@/lib/dateUtils";

export async function evaluateBudgetAlertsForUser(userId: number): Promise<number> {
  const monthKey = toMonthKey();
  const [yearStr, monthStr] = monthKey.split("-");
  const [budgets, txs, recurring, existingNotifs] = await Promise.all([
    listBudgetsForUser(userId, Number(monthStr), Number(yearStr)),
    listTransactionsForUser(userId, { startDate: `${monthKey}-01`, endDate: `${monthKey}-31` }),
    listRecurringForUser(userId),
    listNotificationsForUser(userId),
  ]);

  const existingUnreadTitles = new Set(
    existingNotifs.filter((n) => n.read === 0).map((n) => n.title)
  );

  let created = 0;
  for (const budget of budgets) {
    const spentMinor = txs
      .filter((t) => t.type === "expense" && t.category === budget.category)
      .reduce((sum, t) => sum + t.amountMinor, 0);
    const ratio = budget.limitMinor > 0 ? spentMinor / budget.limitMinor : 0;
    if (ratio >= 0.9) {
      const title =
        ratio >= 1
          ? `Over budget: ${budget.category}`
          : `Approaching limit: ${budget.category}`;
      if (!existingUnreadTitles.has(title)) {
        await createNotificationForUser({
          userId,
          type: ratio >= 1 ? "error" : "warning",
          title,
          message: `${budget.category} is at ${Math.round(ratio * 100)}% of its monthly budget.`,
        });
        existingUnreadTitles.add(title);
        created++;
      }
    }
  }

  // Evaluate 7-day-ahead recurring & subscription renewals
  const todayMs = new Date(`${toIsoDate()}T00:00:00Z`).getTime();
  for (const item of recurring) {
    if (item.active !== 1) continue;
    const dueMs = new Date(`${item.nextDate}T00:00:00Z`).getTime();
    const daysAhead = Math.ceil((dueMs - todayMs) / 86_400_000);
    if (daysAhead >= 0 && daysAhead <= 7) {
      const title = `Upcoming renewal: ${item.name}`;
      if (!existingUnreadTitles.has(title)) {
        await createNotificationForUser({
          userId,
          type: daysAhead <= 3 ? "warning" : "info",
          title,
          message: `${item.name} renews in ${daysAhead === 0 ? "today" : `${daysAhead} day(s)`} on ${item.nextDate}.`,
        });
        existingUnreadTitles.add(title);
        created++;
      }
    }
  }

  return created;
}
