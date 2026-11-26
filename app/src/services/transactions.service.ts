import { ApiError } from "@/lib/api-errors";
import { toMinorUnits } from "@/lib/currency";
import { evaluateBudgetAlertsForUser } from "@/lib/alerts";
import { insertAuditLog } from "@/repositories/audit.repo";
import { adjustAccountBalanceForUser, findAccountByIdForUser } from "@/repositories/accounts.repo";
import {
  listAutomationRulesForUser,
  unlockAchievementForUser,
} from "@/repositories/planning.repo";
import {
  createTransactionRecord,
  deleteTransactionForUser,
  findTransactionByIdForUser,
  listAttachmentsForUser,
  listTransactionsForUser,
  updateTransactionForUser,
} from "@/repositories/transactions.repo";

export async function listUserTransactions(
  userId: number,
  filters?: {
    startDate?: string;
    endDate?: string;
    category?: string;
    type?: "expense" | "earning" | "transfer";
    accountId?: number;
  }
) {
  const [rows, attachments] = await Promise.all([
    listTransactionsForUser(userId, filters),
    listAttachmentsForUser(userId),
  ]);
  const attByTx = new Map<
    number,
    Array<{ fileToken: string; fileName: string; mimeType: string }>
  >();
  for (const att of attachments) {
    const arr = attByTx.get(att.transactionId) ?? [];
    arr.push({ fileToken: att.fileToken, fileName: att.fileName, mimeType: att.mimeType });
    attByTx.set(att.transactionId, arr);
  }
  return rows.map((row) => ({
    ...row,
    attachments: attByTx.get(row.id) ?? [],
  }));
}

export async function createUserTransaction(input: {
  userId: number;
  actorEmail: string;
  type: "expense" | "earning" | "transfer";
  amount: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  accountId?: number | null;
  toAccountId?: number | null;
  taxSuggested?: boolean;
  ipAddress?: string;
  userAgent?: string;
}) {
  const amountMinor = toMinorUnits(input.amount);
  let resolvedCategory = input.category;
  let resolvedTaxSuggested = input.taxSuggested ? 1 : 0;

  if (input.accountId) {
    const acc = await findAccountByIdForUser(input.accountId, input.userId);
    if (!acc) {
      throw new ApiError(404, "ACCOUNT_NOT_FOUND", "Selected account does not exist.");
    }
  }

  if (input.type === "transfer" && input.toAccountId) {
    const dst = await findAccountByIdForUser(input.toAccountId, input.userId);
    if (!dst) {
      throw new ApiError(404, "TARGET_ACCOUNT_NOT_FOUND", "Destination account does not exist.");
    }
  }

  const rules = await listAutomationRulesForUser(input.userId);
  const descLower = input.description.toLowerCase();
  for (const rule of rules) {
    if (!rule.active) continue;
    const matched =
      rule.triggerType === "description_contains"
        ? descLower.includes(rule.triggerValue.toLowerCase())
        : input.amount >= Number(rule.triggerValue || 0);
    if (matched) {
      if (rule.actionType === "set_category") {
        resolvedCategory = rule.actionValue;
      } else if (rule.actionType === "flag_tax") {
        resolvedTaxSuggested = 1;
      }
    }
  }

  const created = await createTransactionRecord({
    userId: input.userId,
    accountId: input.accountId ?? null,
    toAccountId: input.toAccountId ?? null,
    type: input.type,
    amountMinor,
    currency: input.currency,
    category: resolvedCategory,
    description: input.description,
    date: input.date,
    taxSuggested: resolvedTaxSuggested,
  });

  if (input.accountId) {
    const delta =
      input.type === "earning"
        ? amountMinor
        : input.type === "expense"
        ? -amountMinor
        : -amountMinor;
    await adjustAccountBalanceForUser(input.accountId, input.userId, delta);
  }
  if (input.type === "transfer" && input.toAccountId) {
    await adjustAccountBalanceForUser(input.toAccountId, input.userId, amountMinor);
  }

  await insertAuditLog({
    userId: input.userId,
    actor: input.actorEmail,
    action: "CREATE",
    entityType: "transaction",
    entityId: created.id,
    oldValue: null,
    newValue: created,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  await unlockAchievementForUser(input.userId, "first_tx");
  const count = (await listTransactionsForUser(input.userId, { limit: 15 })).length;
  if (count >= 10) {
    await unlockAchievementForUser(input.userId, "ten_tx");
  }
  if (input.type === "expense") {
    await evaluateBudgetAlertsForUser(input.userId);
  }

  return created;
}

export async function updateUserTransaction(input: {
  txId: number;
  userId: number;
  actorEmail: string;
  patch: {
    type?: "expense" | "earning" | "transfer";
    amount?: number;
    currency?: string;
    category?: string;
    description?: string;
    date?: string;
    taxSuggested?: boolean;
  };
  ipAddress?: string;
  userAgent?: string;
}) {
  const existing = await findTransactionByIdForUser(input.txId, input.userId);
  if (!existing) {
    throw new ApiError(404, "TRANSACTION_NOT_FOUND", "Transaction not found.");
  }

  const updated = await updateTransactionForUser(input.txId, input.userId, {
    ...(input.patch.type !== undefined ? { type: input.patch.type } : {}),
    ...(input.patch.amount !== undefined ? { amountMinor: toMinorUnits(input.patch.amount) } : {}),
    ...(input.patch.currency !== undefined ? { currency: input.patch.currency } : {}),
    ...(input.patch.category !== undefined ? { category: input.patch.category } : {}),
    ...(input.patch.description !== undefined ? { description: input.patch.description } : {}),
    ...(input.patch.date !== undefined ? { date: input.patch.date } : {}),
    ...(input.patch.taxSuggested !== undefined
      ? { taxSuggested: input.patch.taxSuggested ? 1 : 0 }
      : {}),
  });

  await insertAuditLog({
    userId: input.userId,
    actor: input.actorEmail,
    action: "UPDATE",
    entityType: "transaction",
    entityId: input.txId,
    oldValue: existing,
    newValue: updated,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return updated;
}

export async function deleteUserTransaction(input: {
  txId: number;
  userId: number;
  actorEmail: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const existing = await findTransactionByIdForUser(input.txId, input.userId);
  if (!existing) {
    throw new ApiError(404, "TRANSACTION_NOT_FOUND", "Transaction not found.");
  }

  await deleteTransactionForUser(input.txId, input.userId);

  if (existing.accountId) {
    const reverseDelta =
      existing.type === "earning"
        ? -existing.amountMinor
        : existing.type === "expense"
        ? existing.amountMinor
        : existing.amountMinor;
    await adjustAccountBalanceForUser(existing.accountId, input.userId, reverseDelta);
  }
  if (existing.type === "transfer" && existing.toAccountId) {
    await adjustAccountBalanceForUser(existing.toAccountId, input.userId, -existing.amountMinor);
  }

  await insertAuditLog({
    userId: input.userId,
    actor: input.actorEmail,
    action: "DELETE",
    entityType: "transaction",
    entityId: input.txId,
    oldValue: existing,
    newValue: null,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { deleted: true, id: input.txId };
}
