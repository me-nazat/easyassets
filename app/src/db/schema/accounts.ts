import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const accounts = sqliteTable(
  "accounts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type", {
      enum: ["cash", "bank", "card", "mobile_wallet", "investment", "other"],
    }).notNull(),
    currency: text("currency").notNull().default("BDT"),
    openingBalanceMinor: integer("opening_balance_minor").notNull().default(0),
    currentBalanceMinor: integer("current_balance_minor").notNull().default(0),
    colorTag: text("color_tag").notNull().default("#136dec"),
    isArchived: integer("is_archived").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_accounts_user").on(table.userId),
    index("idx_accounts_user_archived").on(table.userId, table.isArchived),
  ]
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
