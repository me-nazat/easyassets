import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";
import { accounts } from "./accounts";

export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: integer("account_id").references(() => accounts.id, { onDelete: "set null" }),
    toAccountId: integer("to_account_id").references(() => accounts.id, { onDelete: "set null" }),
    type: text("type", { enum: ["expense", "earning", "transfer"] }).notNull(),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    encryptedAmount: text("encrypted_amount"),
    category: text("category").notNull().default("Other"),
    description: text("description").notNull().default(""),
    encryptedDescription: text("encrypted_description"),
    date: text("date")
      .notNull()
      .default(sql`(date('now'))`),
    tourId: integer("tour_id"),
    paidByParticipantId: integer("paid_by_participant_id"),
    splitType: text("split_type", { enum: ["equal", "percentage", "exact"] }).default("equal"),
    taxSuggested: integer("tax_suggested").notNull().default(0),
    isRecurring: integer("is_recurring").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_tx_user").on(table.userId),
    index("idx_tx_user_date").on(table.userId, table.date),
    index("idx_tx_user_cat").on(table.userId, table.category),
    index("idx_tx_user_tour").on(table.userId, table.tourId),
  ]
);

export const transactionAttachments = sqliteTable(
  "transaction_attachments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: integer("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    fileToken: text("file_token").notNull().unique(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    dataUrl: text("data_url").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_tx_attachments_user").on(table.userId),
    index("idx_tx_attachments_tx").on(table.transactionId),
  ]
);

export const customCategories = sqliteTable(
  "custom_categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type", { enum: ["expense", "earning"] }).notNull(),
    icon: text("icon").notNull().default("category"),
    color: text("color").notNull().default("primary"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_custom_categories_user").on(table.userId)]
);

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type TransactionAttachment = typeof transactionAttachments.$inferSelect;
export type CustomCategory = typeof customCategories.$inferSelect;
