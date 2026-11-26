import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { accounts } from "@/db/schema";

export async function listAccountsForUser(userId: number, includeArchived = false) {
  const db = getDb();
  const conditions = [eq(accounts.userId, userId)];
  if (!includeArchived) {
    conditions.push(eq(accounts.isArchived, 0));
  }
  return db
    .select()
    .from(accounts)
    .where(and(...conditions))
    .orderBy(desc(accounts.id));
}

export async function findAccountByIdForUser(accountId: number, userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createAccountRecord(input: {
  userId: number;
  name: string;
  type: "cash" | "bank" | "card" | "mobile_wallet" | "investment" | "other";
  currency: string;
  openingBalanceMinor: number;
  colorTag?: string;
}) {
  const db = getDb();
  const rows = await db
    .insert(accounts)
    .values({
      userId: input.userId,
      name: input.name,
      type: input.type,
      currency: input.currency,
      openingBalanceMinor: input.openingBalanceMinor,
      currentBalanceMinor: input.openingBalanceMinor,
      colorTag: input.colorTag ?? "#136dec",
    })
    .returning();
  return rows[0];
}

export async function updateAccountForUser(
  accountId: number,
  userId: number,
  patch: Partial<{
    name: string;
    type: "cash" | "bank" | "card" | "mobile_wallet" | "investment" | "other";
    currency: string;
    currentBalanceMinor: number;
    colorTag: string;
    isArchived: number;
  }>
) {
  const db = getDb();
  const rows = await db
    .update(accounts)
    .set(patch)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function adjustAccountBalanceForUser(
  accountId: number,
  userId: number,
  deltaMinor: number
) {
  const db = getDb();
  await db
    .update(accounts)
    .set({
      currentBalanceMinor: sql`${accounts.currentBalanceMinor} + ${deltaMinor}`,
    })
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)));
}

export async function deleteAccountForUser(accountId: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .returning();
  return rows[0] ?? null;
}
