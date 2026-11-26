import { and, desc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { customCategories, transactionAttachments, transactions, type Transaction } from "@/db/schema";
import { decryptField, encryptField } from "@/lib/crypto";

export interface DecryptedTransaction extends Omit<Transaction, "encryptedAmount" | "encryptedDescription"> {
  amountMajor: number;
}

function hydrateTransaction(row: Transaction): DecryptedTransaction {
  let description = row.description;
  if (row.encryptedDescription) {
    try {
      description = decryptField(row.encryptedDescription);
    } catch {
      // Fallback to plaintext column if key rotated
    }
  }
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    toAccountId: row.toAccountId,
    type: row.type,
    amountMinor: row.amountMinor,
    amountMajor: row.amountMinor / 100,
    currency: row.currency,
    category: row.category,
    description,
    date: row.date,
    tourId: row.tourId,
    paidByParticipantId: row.paidByParticipantId,
    splitType: row.splitType,
    taxSuggested: row.taxSuggested,
    isRecurring: row.isRecurring,
    createdAt: row.createdAt,
  };
}

export async function listTransactionsForUser(
  userId: number,
  filters?: {
    startDate?: string;
    endDate?: string;
    category?: string;
    type?: "expense" | "earning" | "transfer";
    accountId?: number;
    limit?: number;
  }
): Promise<DecryptedTransaction[]> {
  const db = getDb();
  const conditions = [eq(transactions.userId, userId)];
  if (filters?.startDate) conditions.push(gte(transactions.date, filters.startDate));
  if (filters?.endDate) conditions.push(lte(transactions.date, filters.endDate));
  if (filters?.category) conditions.push(eq(transactions.category, filters.category));
  if (filters?.type) conditions.push(eq(transactions.type, filters.type));
  if (filters?.accountId) conditions.push(eq(transactions.accountId, filters.accountId));

  const rows = await db
    .select()
    .from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.date), desc(transactions.id))
    .limit(filters?.limit ?? 500);

  return rows.map(hydrateTransaction);
}

export async function findTransactionByIdForUser(txId: number, userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, txId), eq(transactions.userId, userId)))
    .limit(1);
  return rows[0] ? hydrateTransaction(rows[0]) : null;
}

export async function createTransactionRecord(input: {
  userId: number;
  accountId?: number | null;
  toAccountId?: number | null;
  type: "expense" | "earning" | "transfer";
  amountMinor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  taxSuggested?: number;
  isRecurring?: number;
}): Promise<DecryptedTransaction> {
  const db = getDb();
  const rows = await db
    .insert(transactions)
    .values({
      userId: input.userId,
      accountId: input.accountId ?? null,
      toAccountId: input.toAccountId ?? null,
      type: input.type,
      amountMinor: input.amountMinor,
      currency: input.currency,
      encryptedAmount: encryptField(String(input.amountMinor)),
      category: input.category,
      description: input.description,
      encryptedDescription: encryptField(input.description),
      date: input.date,
      taxSuggested: input.taxSuggested ?? 0,
      isRecurring: input.isRecurring ?? 0,
    })
    .returning();
  return hydrateTransaction(rows[0]);
}

export async function updateTransactionForUser(
  txId: number,
  userId: number,
  patch: Partial<{
    accountId: number | null;
    type: "expense" | "earning" | "transfer";
    amountMinor: number;
    currency: string;
    category: string;
    description: string;
    date: string;
    taxSuggested: number;
  }>
): Promise<DecryptedTransaction | null> {
  const db = getDb();
  const dbPatch: Record<string, unknown> = { ...patch };
  if (patch.amountMinor !== undefined) {
    dbPatch.encryptedAmount = encryptField(String(patch.amountMinor));
  }
  if (patch.description !== undefined) {
    dbPatch.encryptedDescription = encryptField(patch.description);
  }
  const rows = await db
    .update(transactions)
    .set(dbPatch)
    .where(and(eq(transactions.id, txId), eq(transactions.userId, userId)))
    .returning();
  return rows[0] ? hydrateTransaction(rows[0]) : null;
}

export async function deleteTransactionForUser(txId: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(transactions)
    .where(and(eq(transactions.id, txId), eq(transactions.userId, userId)))
    .returning();
  return rows[0] ? hydrateTransaction(rows[0]) : null;
}

export async function listCustomCategoriesForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(customCategories)
    .where(eq(customCategories.userId, userId))
    .orderBy(desc(customCategories.id));
}

export async function createCustomCategoryForUser(input: {
  userId: number;
  name: string;
  type: "expense" | "earning";
  icon?: string;
  color?: string;
}) {
  const db = getDb();
  const rows = await db
    .insert(customCategories)
    .values({
      userId: input.userId,
      name: input.name,
      type: input.type,
      icon: input.icon ?? "category",
      color: input.color ?? "primary",
    })
    .returning();
  return rows[0];
}

export async function createAttachmentForUser(input: {
  userId: number;
  transactionId: number;
  fileToken: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}) {
  const db = getDb();
  const rows = await db.insert(transactionAttachments).values(input).returning();
  return rows[0];
}

export async function findAttachmentByTokenForUser(fileToken: string, userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(transactionAttachments)
    .where(
      and(
        eq(transactionAttachments.fileToken, fileToken),
        eq(transactionAttachments.userId, userId)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function listAttachmentsForTransaction(transactionId: number, userId: number) {
  const db = getDb();
  return db
    .select()
    .from(transactionAttachments)
    .where(
      and(
        eq(transactionAttachments.transactionId, transactionId),
        eq(transactionAttachments.userId, userId)
      )
    );
}

export async function listAttachmentsForUser(userId: number) {
  const db = getDb();
  return db
    .select({
      id: transactionAttachments.id,
      transactionId: transactionAttachments.transactionId,
      fileToken: transactionAttachments.fileToken,
      fileName: transactionAttachments.fileName,
      mimeType: transactionAttachments.mimeType,
      sizeBytes: transactionAttachments.sizeBytes,
    })
    .from(transactionAttachments)
    .where(eq(transactionAttachments.userId, userId));
}
