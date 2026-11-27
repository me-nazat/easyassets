import { and, desc, eq, inArray, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  billSplits,
  householdExpenses,
  householdMembers,
  households,
  tourChecklistItems,
  tourItineraryItems,
  tourParticipants,
  tours,
  tourSpendings,
} from "@/db/schema";

/* ── Households ── */
export async function listHouseholdsForUser(userId: number) {
  const db = getDb();
  const memberships = await db
    .select({ householdId: householdMembers.householdId })
    .from(householdMembers)
    .where(eq(householdMembers.userId, userId));
  if (memberships.length === 0) {
    return db
      .select()
      .from(households)
      .where(eq(households.userId, userId))
      .orderBy(desc(households.id));
  }
  const memberIds = memberships.map((m) => m.householdId);
  return db
    .select()
    .from(households)
    .where(or(eq(households.userId, userId), inArray(households.id, memberIds)))
    .orderBy(desc(households.id));
}

export async function createHouseholdForUser(input: {
  userId: number;
  name: string;
  inviteCode: string;
}) {
  const db = getDb();
  const rows = await db.insert(households).values(input).returning();
  const hh = rows[0];
  await db.insert(householdMembers).values({
    householdId: hh.id,
    userId: input.userId,
    role: "owner",
  });
  return hh;
}

export async function joinHouseholdByCode(userId: number, inviteCode: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(households)
    .where(eq(households.inviteCode, inviteCode.trim()))
    .limit(1);
  const hh = rows[0];
  if (!hh) return null;
  const existing = await db
    .select()
    .from(householdMembers)
    .where(and(eq(householdMembers.householdId, hh.id), eq(householdMembers.userId, userId)))
    .limit(1);
  if (!existing[0]) {
    await db.insert(householdMembers).values({
      householdId: hh.id,
      userId,
      role: "member",
    });
  }
  return hh;
}

export async function listHouseholdExpensesForUser(userId: number, householdId?: number) {
  const db = getDb();
  const conds = [eq(householdExpenses.userId, userId)];
  if (householdId !== undefined) conds.push(eq(householdExpenses.householdId, householdId));
  return db
    .select()
    .from(householdExpenses)
    .where(and(...conds))
    .orderBy(desc(householdExpenses.id));
}

export async function createHouseholdExpenseForUser(input: {
  householdId: number;
  userId: number;
  description: string;
  amountMinor: number;
  currency: string;
  category: string;
}) {
  const db = getDb();
  const allowedHouseholds = await listHouseholdsForUser(input.userId);
  if (!allowedHouseholds.some((h) => h.id === input.householdId)) {
    return null;
  }
  const rows = await db.insert(householdExpenses).values(input).returning();
  return rows[0];
}

/* ── Bill Splits ── */
export async function listBillSplitsForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(billSplits)
    .where(eq(billSplits.userId, userId))
    .orderBy(desc(billSplits.id));
}

export async function createBillSplitForUser(input: {
  userId: number;
  title: string;
  totalMinor: number;
  currency: string;
  splitMode: "equal" | "percentage" | "exact";
  participantsJson: string;
}) {
  const db = getDb();
  const rows = await db.insert(billSplits).values(input).returning();
  return rows[0];
}

export async function settleBillSplitForUser(id: number, userId: number, settled: number) {
  const db = getDb();
  const rows = await db
    .update(billSplits)
    .set({ settled })
    .where(and(eq(billSplits.id, id), eq(billSplits.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function deleteBillSplitForUser(id: number, userId: number) {
  const db = getDb();
  const rows = await db
    .delete(billSplits)
    .where(and(eq(billSplits.id, id), eq(billSplits.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

/* ── Tours (Trip Budget Manager) ── */
export async function listToursForUser(userId: number) {
  const db = getDb();
  return db.select().from(tours).where(eq(tours.userId, userId)).orderBy(desc(tours.id));
}

export async function findTourByIdForUser(tourId: number, userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(tours)
    .where(and(eq(tours.id, tourId), eq(tours.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findTourByInviteCode(code: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(tours)
    .where(eq(tours.inviteCode, code.trim()))
    .limit(1);
  return rows[0] ?? null;
}

export async function createTourForUser(input: {
  userId: number;
  name: string;
  destination: string;
  currency: string;
  inviteCode: string;
  budgetMinor: number;
  participantNames: string[];
}) {
  const db = getDb();
  const rows = await db
    .insert(tours)
    .values({
      userId: input.userId,
      name: input.name,
      destination: input.destination,
      currency: input.currency,
      inviteCode: input.inviteCode,
      budgetMinor: input.budgetMinor,
    })
    .returning();
  const tour = rows[0];

  for (const [idx, pName] of input.participantNames.entries()) {
    await db.insert(tourParticipants).values({
      tourId: tour.id,
      name: pName.trim(),
      userId: idx === 0 ? input.userId : null,
    });
  }
  return tour;
}

export async function listTourParticipants(tourId: number) {
  const db = getDb();
  return db.select().from(tourParticipants).where(eq(tourParticipants.tourId, tourId));
}

export async function linkTourParticipantToUser(
  participantId: number,
  tourId: number,
  userId: number
) {
  const db = getDb();
  const rows = await db
    .update(tourParticipants)
    .set({ userId })
    .where(and(eq(tourParticipants.id, participantId), eq(tourParticipants.tourId, tourId)))
    .returning();
  return rows[0] ?? null;
}

export async function listTourSpendings(tourId: number, userId: number) {
  const db = getDb();
  return db
    .select()
    .from(tourSpendings)
    .where(and(eq(tourSpendings.tourId, tourId), eq(tourSpendings.userId, userId)))
    .orderBy(desc(tourSpendings.date), desc(tourSpendings.id));
}

export async function createTourSpending(input: {
  tourId: number;
  userId: number;
  paidByParticipantId: number;
  amountMinor: number;
  category: string;
  description: string;
  date: string;
  splitType: "equal" | "percentage" | "exact";
}) {
  const db = getDb();
  const rows = await db.insert(tourSpendings).values(input).returning();
  return rows[0];
}

export async function listTourItinerary(tourId: number, userId: number) {
  const db = getDb();
  return db
    .select()
    .from(tourItineraryItems)
    .where(and(eq(tourItineraryItems.tourId, tourId), eq(tourItineraryItems.userId, userId)))
    .orderBy(tourItineraryItems.day, tourItineraryItems.time);
}

export async function createTourItineraryItem(input: {
  tourId: number;
  userId: number;
  day: number;
  groupTitle: string;
  time: string;
  timeEnd?: string | null;
  title: string;
  location: string;
  type: string;
  costDisplay: string;
  notes: string;
}) {
  const db = getDb();
  const rows = await db.insert(tourItineraryItems).values(input).returning();
  return rows[0];
}

export async function updateTourItineraryItem(
  itemId: number,
  tourId: number,
  userId: number,
  patch: Partial<{
    groupTitle: string;
    time: string;
    timeEnd: string | null;
    title: string;
    location: string;
    type: string;
    costDisplay: string;
  }>
) {
  const db = getDb();
  const rows = await db
    .update(tourItineraryItems)
    .set(patch)
    .where(
      and(
        eq(tourItineraryItems.id, itemId),
        eq(tourItineraryItems.tourId, tourId),
        eq(tourItineraryItems.userId, userId)
      )
    )
    .returning();
  return rows[0] ?? null;
}

export async function listTourChecklist(tourId: number, userId: number) {
  const db = getDb();
  return db
    .select()
    .from(tourChecklistItems)
    .where(and(eq(tourChecklistItems.tourId, tourId), eq(tourChecklistItems.userId, userId)))
    .orderBy(desc(tourChecklistItems.id));
}

export async function createTourChecklistItem(input: {
  tourId: number;
  userId: number;
  name: string;
  category: string;
  assignedTo: string;
}) {
  const db = getDb();
  const rows = await db.insert(tourChecklistItems).values(input).returning();
  return rows[0];
}

export async function toggleTourChecklistItem(id: number, userId: number, completed: number) {
  const db = getDb();
  const rows = await db
    .update(tourChecklistItems)
    .set({ completed })
    .where(and(eq(tourChecklistItems.id, id), eq(tourChecklistItems.userId, userId)))
    .returning();
  return rows[0] ?? null;
}
