import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    currency: text("currency").notNull().default("BDT"),
    locale: text("locale", { enum: ["en", "bn"] }).notNull().default("en"),
    theme: text("theme", { enum: ["dark", "light"] }).notNull().default("dark"),
    privacyMode: integer("privacy_mode").notNull().default(0),
    notifyBudget: integer("notify_budget").notNull().default(1),
    notifyOverspend: integer("notify_overspend").notNull().default(1),
    totpSecret: text("totp_secret"),
    totpEnabled: integer("totp_enabled").notNull().default(0),
    backupCodes: text("backup_codes"),
    passwordUpdatedAt: text("password_updated_at"),
    dashboardLayout: text("dashboard_layout"),
    mobileWidgetOrder: text("mobile_widget_order"),
    benchmarkOptIn: integer("benchmark_opt_in").notNull().default(0),
    demographicAgeTier: text("demographic_age_tier"),
    demographicRegion: text("demographic_region"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_users_email").on(table.email)]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
