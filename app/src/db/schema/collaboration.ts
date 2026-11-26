import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const households = sqliteTable(
  "households",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    inviteCode: text("invite_code").notNull().unique(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_households_user").on(table.userId)]
);

export const householdMembers = sqliteTable(
  "household_members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "member"] }).notNull().default("member"),
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_hh_members_user").on(table.userId),
    index("idx_hh_members_hh").on(table.householdId),
  ]
);

export const householdExpenses = sqliteTable(
  "household_expenses",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    householdId: integer("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    category: text("category").notNull().default("Other"),
    settled: integer("settled").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_hh_expenses_user").on(table.userId),
    index("idx_hh_expenses_hh").on(table.householdId),
  ]
);

export const billSplits = sqliteTable(
  "bill_splits",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    totalMinor: integer("total_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    splitMode: text("split_mode", { enum: ["equal", "percentage", "exact"] })
      .notNull()
      .default("equal"),
    participantsJson: text("participants_json").notNull(),
    settled: integer("settled").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_bill_splits_user").on(table.userId)]
);

export const tours = sqliteTable(
  "tours",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    destination: text("destination").notNull().default(""),
    currency: text("currency").notNull().default("BDT"),
    inviteCode: text("invite_code").notNull().unique(),
    budgetMinor: integer("budget_minor").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_tours_user").on(table.userId)]
);

export const tourParticipants = sqliteTable(
  "tour_participants",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tourId: integer("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
  },
  (table) => [
    index("idx_tour_participants_tour").on(table.tourId),
    index("idx_tour_participants_user").on(table.userId),
  ]
);

export const tourSpendings = sqliteTable(
  "tour_spendings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tourId: integer("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    paidByParticipantId: integer("paid_by_participant_id")
      .notNull()
      .references(() => tourParticipants.id, { onDelete: "cascade" }),
    amountMinor: integer("amount_minor").notNull(),
    category: text("category").notNull().default("Travel"),
    description: text("description").notNull().default(""),
    date: text("date")
      .notNull()
      .default(sql`(date('now'))`),
    splitType: text("split_type", { enum: ["equal", "percentage", "exact"] })
      .notNull()
      .default("equal"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_tour_spendings_tour").on(table.tourId),
    index("idx_tour_spendings_user").on(table.userId),
  ]
);

export const tourItineraryItems = sqliteTable(
  "tour_itinerary_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tourId: integer("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: integer("day").notNull().default(1),
    groupTitle: text("group_title").notNull().default("Day 1"),
    time: text("time").notNull().default("09:00"),
    timeEnd: text("time_end"),
    title: text("title").notNull(),
    location: text("location").notNull().default(""),
    type: text("type").notNull().default("activity"),
    costDisplay: text("cost_display").notNull().default(""),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_tour_itinerary_tour").on(table.tourId),
    index("idx_tour_itinerary_user").on(table.userId),
  ]
);

export const tourChecklistItems = sqliteTable(
  "tour_checklist_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tourId: integer("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("Documents"),
    assignedTo: text("assigned_to").notNull().default("Everyone"),
    completed: integer("completed").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_tour_checklist_tour").on(table.tourId),
    index("idx_tour_checklist_user").on(table.userId),
  ]
);
