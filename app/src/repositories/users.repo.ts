import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, type User } from "@/db/schema";

export async function findUserByEmail(email: string): Promise<User | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);
  return rows[0] ?? null;
}

export async function findUserById(userId: number): Promise<User | null> {
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

export async function createUserRecord(input: {
  name: string;
  email: string;
  passwordHash: string;
  currency?: string;
  locale?: "en" | "bn";
}): Promise<User> {
  const db = getDb();
  const inserted = await db
    .insert(users)
    .values({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      currency: input.currency ?? "BDT",
      locale: input.locale ?? "en",
      theme: "dark",
    })
    .returning();
  return inserted[0];
}

export async function updateUserById(
  userId: number,
  patch: Partial<{
    name: string;
    passwordHash: string;
    currency: string;
    locale: "en" | "bn";
    theme: "dark" | "light";
    privacyMode: number;
    notifyBudget: number;
    notifyOverspend: number;
    totpSecret: string | null;
    totpEnabled: number;
    backupCodes: string | null;
    passwordUpdatedAt: string;
    dashboardLayout: string | null;
    mobileWidgetOrder: string | null;
    benchmarkOptIn: number;
    demographicAgeTier: string | null;
    demographicRegion: string | null;
  }>
): Promise<User | null> {
  const db = getDb();
  const rows = await db
    .update(users)
    .set(patch)
    .where(eq(users.id, userId))
    .returning();
  return rows[0] ?? null;
}
