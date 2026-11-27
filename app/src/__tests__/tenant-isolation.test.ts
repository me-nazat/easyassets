import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.TURSO_DATABASE_URL = "file::memory:";
});

import { getLibsqlClient } from "@/db";
import {
  adjustAccountBalanceForUser,
  createAccountRecord,
  deleteAccountForUser,
  findAccountByIdForUser,
  listAccountsForUser,
  updateAccountForUser,
} from "@/repositories/accounts.repo";
import { insertAuditLog, listAuditLogsForUser } from "@/repositories/audit.repo";
import {
  createBillSplitForUser,
  createHouseholdExpenseForUser,
  createHouseholdForUser,
  createTourForUser,
  deleteBillSplitForUser,
  findTourByIdForUser,
  listBillSplitsForUser,
  listHouseholdExpensesForUser,
  listHouseholdsForUser,
  listTourChecklist,
  listTourItinerary,
  listTourSpendings,
  listToursForUser,
  settleBillSplitForUser,
} from "@/repositories/collaboration.repo";
import {
  createAutomationRuleForUser,
  createDebtForUser,
  createDocumentForUser,
  createGoalForUser,
  createInvestmentForUser,
  createNetWorthItemForUser,
  createNotificationForUser,
  createRecurringForUser,
  createTaxDeductionForUser,
  deleteAutomationRuleForUser,
  deleteBudgetForUser,
  deleteDebtForUser,
  deleteGoalForUser,
  deleteInvestmentForUser,
  deleteNetWorthItemForUser,
  deleteRecurringForUser,
  insertChatMessageForUser,
  listAchievementsForUser,
  listAutomationRulesForUser,
  listBudgetsForUser,
  listChatMessagesForUser,
  listDebtsForUser,
  listDocumentsForUser,
  listGoalsForUser,
  listInvestmentsForUser,
  listNetWorthForUser,
  listNotificationsForUser,
  listRecurringForUser,
  listTaxDeductionsForUser,
  markNotificationReadForUser,
  unlockAchievementForUser,
  updateDebtForUser,
  updateGoalForUser,
  updateInvestmentForUser,
  updateNetWorthItemForUser,
  updateRecurringForUser,
  updateTaxDeductionStatusForUser,
  upsertBudgetForUser,
  upsertRoundUpSettingsForUser,
  getRoundUpSettingsForUser,
} from "@/repositories/planning.repo";
import {
  createSessionRecord,
  findActiveSessionByIdForUser,
  listSessionsForUser,
  revokeSessionForUser,
} from "@/repositories/sessions.repo";
import {
  createAttachmentForUser,
  createTransactionRecord,
  deleteTransactionForUser,
  findAttachmentByTokenForUser,
  findTransactionByIdForUser,
  listAttachmentsForTransaction,
  listAttachmentsForUser,
  listTransactionsForUser,
  updateTransactionForUser,
} from "@/repositories/transactions.repo";
import { createUserRecord } from "@/repositories/users.repo";

describe("Multi-Tenant Repository Isolation Audit (D.6)", () => {
  let userAId: number;
  let userBId: number;

  beforeAll(async () => {
    // Sync env URL cleanly in case hoisted string evaluated differently
    const actualUrl = getLibsqlClient();
    const sqlPath = path.join(process.cwd(), "drizzle/migrations/0000_amusing_luke_cage.sql");
    const rawSql = fs.readFileSync(sqlPath, "utf8");
    const cleanSql = rawSql.replace(/--> statement-breakpoint/g, ";");
    await actualUrl.executeMultiple(cleanSql);

    const userA = await createUserRecord({
      name: "Tenant Alpha",
      email: "alpha@easyassets.test",
      passwordHash: "hash-a-not-used",
    });
    const userB = await createUserRecord({
      name: "Tenant Beta",
      email: "beta@easyassets.test",
      passwordHash: "hash-b-not-used",
    });
    userAId = userA.id;
    userBId = userB.id;
  });

  it("prevents User B from reading, updating, or deleting any User A entity across all repositories", async () => {
    // Accounts
    const accA = await createAccountRecord({
      userId: userAId,
      name: "Alpha Vault",
      type: "bank",
      currency: "BDT",
      openingBalanceMinor: 100_000,
    });
    expect(await listAccountsForUser(userBId)).toEqual([]);
    expect(await findAccountByIdForUser(accA.id, userBId)).toBeNull();
    expect(await updateAccountForUser(accA.id, userBId, { name: "Hijacked" })).toBeNull();
    await adjustAccountBalanceForUser(accA.id, userBId, -50_000);
    expect(await deleteAccountForUser(accA.id, userBId)).toBeNull();
    expect((await findAccountByIdForUser(accA.id, userAId))?.currentBalanceMinor).toBe(100_000);

    // Transactions & Encrypted Fields & Attachments
    const txA = await createTransactionRecord({
      userId: userAId,
      accountId: accA.id,
      type: "expense",
      amountMinor: 25_000,
      currency: "BDT",
      category: "Food",
      description: "Alpha Private Note",
      date: "2026-11-15",
    });
    const attA = await createAttachmentForUser({
      userId: userAId,
      transactionId: txA.id,
      fileToken: "tok-alpha-secret-999",
      fileName: "receipt.pdf",
      mimeType: "application/pdf",
      sizeBytes: 128,
      dataUrl: "data:application/pdf;base64,AA==",
    });
    expect(await listTransactionsForUser(userBId)).toEqual([]);
    expect(await findTransactionByIdForUser(txA.id, userBId)).toBeNull();
    expect(await updateTransactionForUser(txA.id, userBId, { category: "Hacked" })).toBeNull();
    expect(await deleteTransactionForUser(txA.id, userBId)).toBeNull();
    expect(await listAttachmentsForUser(userBId)).toEqual([]);
    expect(await listAttachmentsForTransaction(txA.id, userBId)).toEqual([]);
    expect(await findAttachmentByTokenForUser(attA.fileToken, userBId)).toBeNull();
    expect(await findAttachmentByTokenForUser(attA.fileToken, userAId)).not.toBeNull();

    // Planning entities (Budgets, NetWorth, Goals, Debts, Investments, Recurring, Rules, Notifications, Chat, Docs, Tax, Achievements, RoundUp)
    const budgetA = await upsertBudgetForUser({
      userId: userAId,
      category: "Food",
      limitMinor: 150_000,
      currency: "BDT",
      month: 11,
      year: 2026,
    });
    expect(await listBudgetsForUser(userBId, 11, 2026)).toEqual([]);
    expect(await deleteBudgetForUser(budgetA.id, userBId)).toBeNull();

    const nwA = await createNetWorthItemForUser({
      userId: userAId,
      label: "Dhanmondi Flat",
      kind: "asset",
      amountMinor: 5_000_000,
      currency: "BDT",
      recordedDate: "2026-11-15",
    });
    expect(await listNetWorthForUser(userBId)).toEqual([]);
    expect(await updateNetWorthItemForUser(nwA.id, userBId, { amountMinor: 1 })).toBeNull();
    expect(await deleteNetWorthItemForUser(nwA.id, userBId)).toBeNull();

    const goalA = await createGoalForUser({
      userId: userAId,
      name: "Emergency",
      targetMinor: 200_000,
      currency: "BDT",
    });
    expect(await listGoalsForUser(userBId)).toEqual([]);
    expect(await updateGoalForUser(goalA.id, userBId, { savedMinor: 200_000 })).toBeNull();
    expect(await deleteGoalForUser(goalA.id, userBId)).toBeNull();

    const debtA = await createDebtForUser({
      userId: userAId,
      name: "Card",
      debtType: "credit_card",
      balanceMinor: 50_000,
      currency: "BDT",
      aprBps: 1800,
      minimumPaymentMinor: 5_000,
    });
    expect(await listDebtsForUser(userBId)).toEqual([]);
    expect(await updateDebtForUser(debtA.id, userBId, { balanceMinor: 0 })).toBeNull();
    expect(await deleteDebtForUser(debtA.id, userBId)).toBeNull();

    const invA = await createInvestmentForUser({
      userId: userAId,
      assetType: "stock",
      ticker: "GP",
      name: "Grameenphone",
      quantityMilli: 10000,
      avgCostMinor: 30000,
      currentPriceMinor: 32000,
      currency: "BDT",
    });
    expect(await listInvestmentsForUser(userBId)).toEqual([]);
    expect(await updateInvestmentForUser(invA.id, userBId, { quantityMilli: 0 })).toBeNull();
    expect(await deleteInvestmentForUser(invA.id, userBId)).toBeNull();

    const recA = await createRecurringForUser({
      userId: userAId,
      name: "Fiber",
      kind: "subscription",
      type: "expense",
      amountMinor: 120_000,
      currency: "BDT",
      category: "Utilities",
      frequency: "monthly",
      nextDate: "2026-12-01",
    });
    expect(await listRecurringForUser(userBId)).toEqual([]);
    expect(await updateRecurringForUser(recA.id, userBId, { active: 0 })).toBeNull();
    expect(await deleteRecurringForUser(recA.id, userBId)).toBeNull();

    const ruleA = await createAutomationRuleForUser({
      userId: userAId,
      name: "Tag Ride",
      triggerType: "description_contains",
      triggerValue: "Pathao",
      actionType: "set_category",
      actionValue: "Transport",
    });
    expect(await listAutomationRulesForUser(userBId)).toEqual([]);
    expect(await deleteAutomationRuleForUser(ruleA.id, userBId)).toBeNull();

    const notifA = await createNotificationForUser({
      userId: userAId,
      type: "info",
      title: "Private Alert",
      message: "Secret details",
    });
    expect(await listNotificationsForUser(userBId)).toEqual([]);
    await markNotificationReadForUser(notifA.id, userBId);
    expect((await listNotificationsForUser(userAId))[0]?.read).toBe(0);

    await insertChatMessageForUser({
      userId: userAId,
      sessionId: "default",
      role: "user",
      content: "Alpha salary info",
    });
    expect(await listChatMessagesForUser(userBId, "default")).toEqual([]);

    await createDocumentForUser({
      userId: userAId,
      fileName: "alpha-tin.pdf",
      mimeType: "application/pdf",
      documentType: "tax",
      ocrText: "Alpha TIN",
    });
    expect(await listDocumentsForUser(userBId)).toEqual([]);

    const taxA = await createTaxDeductionForUser({
      userId: userAId,
      taxYear: 2026,
      deductionCategory: "DPS",
      amountMinor: 60_000,
      currency: "BDT",
    });
    expect(await listTaxDeductionsForUser(userBId)).toEqual([]);
    expect(await updateTaxDeductionStatusForUser(taxA.id, userBId, "verified")).toBeNull();

    await unlockAchievementForUser(userAId, "first_tx");
    expect(await listAchievementsForUser(userBId)).toEqual([]);

    await upsertRoundUpSettingsForUser({
      userId: userAId,
      enabled: 1,
      roundingTierMinor: 1000,
      multiplierBps: 10000,
      targetGoalId: goalA.id,
    });
    expect(await getRoundUpSettingsForUser(userBId)).toBeNull();

    // Collaboration (Households, Bill Splits, Tours)
    const hhA = await createHouseholdForUser({
      userId: userAId,
      name: "Alpha Family",
      inviteCode: "ALPHA999",
    });
    expect(await listHouseholdsForUser(userBId)).toEqual([]);
    expect(await listHouseholdExpensesForUser(userBId, hhA.id)).toEqual([]);
    expect(
      await createHouseholdExpenseForUser({
        householdId: hhA.id,
        userId: userBId,
        description: "Cross-tenant expense",
        amountMinor: 10_000,
        currency: "BDT",
        category: "Food",
      })
    ).toBeNull();

    const splitA = await createBillSplitForUser({
      userId: userAId,
      title: "Alpha Dinner",
      totalMinor: 200_000,
      currency: "BDT",
      splitMode: "equal",
      participantsJson: "[]",
    });
    expect(await listBillSplitsForUser(userBId)).toEqual([]);
    expect(await settleBillSplitForUser(splitA.id, userBId, 1)).toBeNull();
    expect(await deleteBillSplitForUser(splitA.id, userBId)).toBeNull();

    const tourA = await createTourForUser({
      userId: userAId,
      name: "Sylhet Trip",
      destination: "Sylhet",
      currency: "BDT",
      inviteCode: "SYLHET11",
      budgetMinor: 500_000,
      participantNames: ["Alpha"],
    });
    expect(await listToursForUser(userBId)).toEqual([]);
    expect(await findTourByIdForUser(tourA.id, userBId)).toBeNull();
    expect(await listTourSpendings(tourA.id, userBId)).toEqual([]);
    expect(await listTourItinerary(tourA.id, userBId)).toEqual([]);
    expect(await listTourChecklist(tourA.id, userBId)).toEqual([]);

    // Sessions & Audit Logs
    const sessA = await createSessionRecord({
      userId: userAId,
      tokenHash: "hash-a-token",
      expiresAt: "2099-01-01T00:00:00Z",
      deviceFingerprint: "fp-a",
      deviceName: "Mac",
      ipAddress: "127.0.0.1",
      userAgent: "TestAgent",
    });
    expect(await listSessionsForUser(userBId)).toEqual([]);
    expect(await findActiveSessionByIdForUser(sessA.id, userBId)).toBeNull();
    await revokeSessionForUser(sessA.id, userBId);
    expect(await findActiveSessionByIdForUser(sessA.id, userAId)).not.toBeNull();

    await insertAuditLog({
      userId: userAId,
      actor: "alpha@easyassets.test",
      action: "CREATE",
      entityType: "transaction",
      entityId: txA.id,
    });
    expect(await listAuditLogsForUser(userBId)).toEqual([]);
  });
});
