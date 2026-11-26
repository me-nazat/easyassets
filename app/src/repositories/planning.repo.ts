import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  automationRules,
  bankImportBatches,
  bankImportQueue,
  budgets,
  chatMessages,
  debts,
  financialSnapshots,
  investmentHoldings,
  netWorthSnapshots,
  notifications,
  pushSubscriptions,
  recurringTransactions,
  roundUpSettings,
  savingsGoals,
  taxDeductions,
  userAchievements,
  vaultDocuments,
} from "@/db/schema";

/* ── Budgets ── */
export async function listBudgetsForUser(userId: number, month?: number, year?: number) {
  const db = getDb();
  const conds = [eq(budgets.userId, userId)];
  if (month !== undefined) conds.push(eq(budgets.month, month));
  if (year !== undefined) conds.push(eq(budgets.year, year));
  return db.select().from(budgets).where(and(...conds)).orderBy(desc(budgets.id));
}

export async function upsertBudgetForUser(input: {
  userId: number;
  category: string;
  limitMinor: number;
  currency: string;
  month: number;
  year: number;
  periodType?: "monthly" | "weekly" | "biweekly" | "custom";
  rolloverEnabled?: number;
}) {
  const db = getDb();
  const existing = await db
    .select()
    .from(budgets)
    .where(
      and(
        eq(budgets.userId, input.userId),
        eq(budgets.category, input.category),
        eq(budgets.month, input.month),
        eq(budgets.year, input.year)
      )
    )
    .limit(1);

  if (existing[0]) {
    const rows = await db
      .update(budgets)
      .set({
        limitMinor: input.limitMinor,
        currency: input.currency,
        periodType: input.periodType ?? existing[0].periodType,
        rolloverEnabled: input.rolloverEnabled ?? existing[0].rolloverEnabled,
      })
      .where(and(eq(budgets.id, existing[0].id), eq(budgets.userId, input.userId)))
      .returning();
    return rows[0];
  }

  const rows = await db
    .insert(budgets)
    .values({
      userId: input.userId,
      category: input.category,
      limitMinor: input.limitMinor,
      currency: input.currency,
      month: input.month,
      year: input.year,
      periodType: input.periodType ?? "monthly",
      rolloverEnabled: input.rolloverEnabled ?? 0,
    })
    .returning();
  return rows[0];
}

export async function deleteBudgetForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(budgets)
    .where(and(eq(budgets.id, id), eq(budgets.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Net Worth Ledger ── */
export async function listNetWorthForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(netWorthSnapshots)
    .where(eq(netWorthSnapshots.userId, userId))
    .orderBy(desc(netWorthSnapshots.recordedDate), desc(netWorthSnapshots.id));
}

export async function createNetWorthItemForUser(input: {
  userId: number;
  label: string;
  kind: "asset" | "liability" | "snapshot";
  amountMinor: number;
  currency: string;
  encryptedAmount?: string;
  note?: string;
  recordedDate: string;
}) {
  const db = getDb();
  const rows = await db.insert(netWorthSnapshots).values(input).returning();
  return rows[0];
}

export async function deleteNetWorthItemForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(netWorthSnapshots)
    .where(and(eq(netWorthSnapshots.id, id), eq(netWorthSnapshots.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function updateNetWorthItemForUser(
  id: number,
  userId: number,
  patch: Partial<{
    label: string;
    kind: "asset" | "liability" | "snapshot";
    amountMinor: number;
    currency: string;
    encryptedAmount: string;
    note: string;
    recordedDate: string;
  }>
) {
  const db = getDb();
  const rows = await db
    .update(netWorthSnapshots)
    .set(patch)
    .where(and(eq(netWorthSnapshots.id, id), eq(netWorthSnapshots.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Savings Goals ── */
export async function listGoalsForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(savingsGoals)
    .where(eq(savingsGoals.userId, userId))
    .orderBy(desc(savingsGoals.id));
}

export async function createGoalForUser(input: {
  userId: number;
  name: string;
  targetMinor: number;
  savedMinor?: number;
  currency: string;
  deadline?: string | null;
}) {
  const db = getDb();
  const rows = await db
    .insert(savingsGoals)
    .values({
      userId: input.userId,
      name: input.name,
      targetMinor: input.targetMinor,
      savedMinor: input.savedMinor ?? 0,
      currency: input.currency,
      deadline: input.deadline ?? null,
    })
    .returning();
  return rows[0];
}

export async function updateGoalForUser(
  id: number,
  userId: number,
  patch: Partial<{ name: string; targetMinor: number; savedMinor: number; deadline: string | null }>
) {
  const db = getDb();
  const rows = await db
    .update(savingsGoals)
    .set(patch)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteGoalForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(savingsGoals)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Debts ── */
export async function listDebtsForUser(userId: number) {
  const db = getDb();
  return db.select().from(debts).where(eq(debts.userId, userId)).orderBy(desc(debts.id));
}

export async function createDebtForUser(input: {
  userId: number;
  name: string;
  debtType: "credit_card" | "personal_loan" | "student_loan" | "bnpl" | "mortgage" | "other";
  balanceMinor: number;
  currency: string;
  aprBps: number;
  minimumPaymentMinor: number;
  dueDayOfMonth?: number | null;
}) {
  const db = getDb();
  const rows = await db
    .insert(debts)
    .values({
      userId: input.userId,
      name: input.name,
      debtType: input.debtType,
      balanceMinor: input.balanceMinor,
      initialBalanceMinor: input.balanceMinor,
      currency: input.currency,
      aprBps: input.aprBps,
      minimumPaymentMinor: input.minimumPaymentMinor,
      dueDayOfMonth: input.dueDayOfMonth ?? null,
    })
    .returning();
  return rows[0];
}

export async function updateDebtForUser(
  id: number,
  userId: number,
  patch: Partial<{ balanceMinor: number; aprBps: number; minimumPaymentMinor: number }>
) {
  const db = getDb();
  const rows = await db
    .update(debts)
    .set(patch)
    .where(and(eq(debts.id, id), eq(debts.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteDebtForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(debts)
    .where(and(eq(debts.id, id), eq(debts.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Investments ── */
export async function listInvestmentsForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(investmentHoldings)
    .where(eq(investmentHoldings.userId, userId))
    .orderBy(desc(investmentHoldings.id));
}

export async function createInvestmentForUser(input: {
  userId: number;
  assetType: "stock" | "etf" | "crypto" | "bond" | "mutual_fund" | "other";
  ticker: string;
  name: string;
  quantityMilli: number;
  avgCostMinor: number;
  currentPriceMinor: number;
  currency: string;
  notes?: string;
}) {
  const db = getDb();
  const rows = await db.insert(investmentHoldings).values(input).returning();
  return rows[0];
}

export async function updateInvestmentForUser(
  id: number,
  userId: number,
  patch: Partial<{ quantityMilli: number; avgCostMinor: number; currentPriceMinor: number }>
) {
  const db = getDb();
  const rows = await db
    .update(investmentHoldings)
    .set(patch)
    .where(and(eq(investmentHoldings.id, id), eq(investmentHoldings.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteInvestmentForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(investmentHoldings)
    .where(and(eq(investmentHoldings.id, id), eq(investmentHoldings.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Recurring & Subscriptions ── */
export async function listRecurringForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(recurringTransactions)
    .where(eq(recurringTransactions.userId, userId))
    .orderBy(desc(recurringTransactions.id));
}

export async function createRecurringForUser(input: {
  userId: number;
  name: string;
  kind: "recurring" | "subscription";
  type: "expense" | "earning";
  amountMinor: number;
  currency: string;
  category: string;
  frequency: "weekly" | "monthly" | "yearly";
  nextDate: string;
}) {
  const db = getDb();
  const rows = await db.insert(recurringTransactions).values(input).returning();
  return rows[0];
}

export async function updateRecurringForUser(
  id: number,
  userId: number,
  patch: Partial<{ active: number; nextDate: string; amountMinor: number }>
) {
  const db = getDb();
  const rows = await db
    .update(recurringTransactions)
    .set(patch)
    .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteRecurringForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(recurringTransactions)
    .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Automation Rules ── */
export async function listAutomationRulesForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(automationRules)
    .where(eq(automationRules.userId, userId))
    .orderBy(automationRules.priority, desc(automationRules.id));
}

export async function createAutomationRuleForUser(input: {
  userId: number;
  name: string;
  triggerType: "description_contains" | "amount_above";
  triggerValue: string;
  actionType: "set_category" | "flag_tax";
  actionValue: string;
}) {
  const db = getDb();
  const rows = await db.insert(automationRules).values(input).returning();
  return rows[0];
}

export async function toggleAutomationRuleForUser(id: number, userId: number, active: number) {
  const db = getDb();
  const rows = await db
    .update(automationRules)
    .set({ active })
    .where(and(eq(automationRules.id, id), eq(automationRules.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteAutomationRuleForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(automationRules)
    .where(and(eq(automationRules.id, id), eq(automationRules.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Notifications & Push ── */
export async function listNotificationsForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.id))
    .limit(50);
}

export async function createNotificationForUser(input: {
  userId: number;
  type: "info" | "warning" | "success" | "error";
  title: string;
  message: string;
}) {
  const db = getDb();
  const rows = await db.insert(notifications).values(input).returning();
  return rows[0];
}

export async function markNotificationReadForUser(id: number, userId: number) {
  const db = getDb();
  await db
    .update(notifications)
    .set({ read: 1 })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
}

export async function markAllNotificationsReadForUser(userId: number) {
  const db = getDb();
  await db.update(notifications).set({ read: 1 }).where(eq(notifications.userId, userId));
}

export async function savePushSubscriptionForUser(input: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  const db = getDb();
  const rows = await db.insert(pushSubscriptions).values(input).returning();
  return rows[0];
}

/* ── AI Chat Messages ── */
export async function listChatMessagesForUser(userId: number, sessionId: string, limit = 50) {
  const db = getDb();
  const rows = await db
    .select()
    .from(chatMessages)
    .where(and(eq(chatMessages.userId, userId), eq(chatMessages.sessionId, sessionId)))
    .orderBy(desc(chatMessages.id))
    .limit(limit);
  return rows.reverse();
}

export async function insertChatMessageForUser(input: {
  userId: number;
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
}) {
  const db = getDb();
  const rows = await db.insert(chatMessages).values(input).returning();
  return rows[0];
}

export async function clearChatMessagesForUser(userId: number, sessionId?: string) {
  const db = getDb();
  if (sessionId) {
    await db
      .delete(chatMessages)
      .where(and(eq(chatMessages.userId, userId), eq(chatMessages.sessionId, sessionId)));
  } else {
    await db.delete(chatMessages).where(eq(chatMessages.userId, userId));
  }
}

/* ── Vault Documents, Tax, Achievements, Round-Ups, Bank Import, Snapshots ── */
export async function listDocumentsForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(vaultDocuments)
    .where(eq(vaultDocuments.userId, userId))
    .orderBy(desc(vaultDocuments.id));
}

export async function createDocumentForUser(input: {
  userId: number;
  fileName: string;
  mimeType: string;
  documentType: string;
  ocrText: string;
  driveFileId?: string | null;
  linkedTransactionId?: number | null;
}) {
  const db = getDb();
  const rows = await db.insert(vaultDocuments).values(input).returning();
  return rows[0];
}

export async function listTaxDeductionsForUser(userId: number, taxYear?: number) {
  const db = getDb();
  const conds = [eq(taxDeductions.userId, userId)];
  if (taxYear !== undefined) conds.push(eq(taxDeductions.taxYear, taxYear));
  return db.select().from(taxDeductions).where(and(...conds)).orderBy(desc(taxDeductions.id));
}

export async function createTaxDeductionForUser(input: {
  userId: number;
  taxYear: number;
  deductionCategory: string;
  amountMinor: number;
  currency: string;
  transactionId?: number | null;
  status?: "pending" | "verified" | "dismissed";
}) {
  const db = getDb();
  const rows = await db.insert(taxDeductions).values(input).returning();
  return rows[0];
}

export async function updateTaxDeductionStatusForUser(
  id: number,
  userId: number,
  status: "pending" | "verified" | "dismissed"
) {
  const db = getDb();
  const rows = await db
    .update(taxDeductions)
    .set({ status })
    .where(and(eq(taxDeductions.id, id), eq(taxDeductions.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function listAchievementsForUser(userId: number) {
  const db = getDb();
  return db.select().from(userAchievements).where(eq(userAchievements.userId, userId));
}

export async function unlockAchievementForUser(userId: number, badgeKey: string) {
  const db = getDb();
  const existing = await db
    .select()
    .from(userAchievements)
    .where(and(eq(userAchievements.userId, userId), eq(userAchievements.badgeKey, badgeKey)))
    .limit(1);
  if (existing[0]) return existing[0];
  const rows = await db.insert(userAchievements).values({ userId, badgeKey }).returning();
  return rows[0];
}

export async function getRoundUpSettingsForUser(userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(roundUpSettings)
    .where(eq(roundUpSettings.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsertRoundUpSettingsForUser(input: {
  userId: number;
  enabled: number;
  roundingTierMinor: number;
  multiplierBps: number;
  targetGoalId: number | null;
}) {
  const db = getDb();
  const existing = await getRoundUpSettingsForUser(input.userId);
  if (existing) {
    const rows = await db
      .update(roundUpSettings)
      .set({
        enabled: input.enabled,
        roundingTierMinor: input.roundingTierMinor,
        multiplierBps: input.multiplierBps,
        targetGoalId: input.targetGoalId,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(roundUpSettings.id, existing.id), eq(roundUpSettings.userId, input.userId)))
      .returning();
    return rows[0];
  }
  const rows = await db.insert(roundUpSettings).values(input).returning();
  return rows[0];
}

export async function listImportBatchesForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(bankImportBatches)
    .where(eq(bankImportBatches.userId, userId))
    .orderBy(desc(bankImportBatches.id));
}

export async function createImportBatchForUser(input: {
  userId: number;
  bankName: string;
  fileName: string;
  totalRows: number;
  importedRows: number;
}) {
  const db = getDb();
  const rows = await db.insert(bankImportBatches).values(input).returning();
  return rows[0];
}

export async function listImportReviewQueueForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(bankImportQueue)
    .where(and(eq(bankImportQueue.userId, userId), eq(bankImportQueue.resolution, "pending")))
    .orderBy(desc(bankImportQueue.id));
}

export async function createImportQueueRowForUser(input: {
  userId: number;
  batchId: number;
  rowJson: string;
  possibleMatchTransactionId?: number | null;
}) {
  const db = getDb();
  const rows = await db.insert(bankImportQueue).values(input).returning();
  return rows[0];
}

export async function resolveImportQueueRowForUser(
  id: number,
  userId: number,
  resolution: "kept_both" | "merged" | "discarded"
) {
  const db = getDb();
  const rows = await db
    .update(bankImportQueue)
    .set({ resolution })
    .where(and(eq(bankImportQueue.id, id), eq(bankImportQueue.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function createFinancialSnapshotForUser(input: {
  userId: number;
  shareToken: string;
  payloadJson: string;
  expiresAt: string;
}) {
  const db = getDb();
  const rows = await db.insert(financialSnapshots).values(input).returning();
  return rows[0];
}

export async function findSnapshotByToken(shareToken: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(financialSnapshots)
    .where(eq(financialSnapshots.shareToken, shareToken))
    .limit(1);
  return rows[0] ?? null;
}
