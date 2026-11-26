import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";
import { transactions } from "./transactions";

export const budgets = sqliteTable(
  "budgets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    limitMinor: integer("limit_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    month: integer("month").notNull(),
    year: integer("year").notNull(),
    periodType: text("period_type", { enum: ["monthly", "weekly", "biweekly", "custom"] })
      .notNull()
      .default("monthly"),
    rolloverEnabled: integer("rollover_enabled").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_budgets_user_period").on(table.userId, table.year, table.month)]
);

export const netWorthSnapshots = sqliteTable(
  "net_worth_snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Net Worth Snapshot"),
    kind: text("kind", { enum: ["asset", "liability", "snapshot"] })
      .notNull()
      .default("asset"),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    encryptedAmount: text("encrypted_amount"),
    note: text("note").notNull().default(""),
    recordedDate: text("recorded_date")
      .notNull()
      .default(sql`(date('now'))`),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_net_worth_user").on(table.userId, table.recordedDate)]
);

export const savingsGoals = sqliteTable(
  "savings_goals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    targetMinor: integer("target_minor").notNull(),
    savedMinor: integer("saved_minor").notNull().default(0),
    currency: text("currency").notNull().default("BDT"),
    encryptedTarget: text("encrypted_target"),
    encryptedSaved: text("encrypted_saved"),
    deadline: text("deadline"),
    lastMilestoneHit: integer("last_milestone_hit").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_savings_goals_user").on(table.userId)]
);

export const debts = sqliteTable(
  "debts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    debtType: text("debt_type", {
      enum: ["credit_card", "personal_loan", "student_loan", "bnpl", "mortgage", "other"],
    }).notNull(),
    balanceMinor: integer("balance_minor").notNull(),
    initialBalanceMinor: integer("initial_balance_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    aprBps: integer("apr_bps").notNull().default(0),
    minimumPaymentMinor: integer("minimum_payment_minor").notNull().default(0),
    dueDayOfMonth: integer("due_day_of_month"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_debts_user").on(table.userId)]
);

export const investmentHoldings = sqliteTable(
  "investment_holdings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assetType: text("asset_type", {
      enum: ["stock", "etf", "crypto", "bond", "mutual_fund", "other"],
    }).notNull(),
    ticker: text("ticker").notNull(),
    name: text("name").notNull(),
    quantityMilli: integer("quantity_milli").notNull(),
    avgCostMinor: integer("avg_cost_minor").notNull(),
    currentPriceMinor: integer("current_price_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_investments_user").on(table.userId)]
);

export const recurringTransactions = sqliteTable(
  "recurring_transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["recurring", "subscription"] })
      .notNull()
      .default("subscription"),
    type: text("type", { enum: ["expense", "earning"] })
      .notNull()
      .default("expense"),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    category: text("category").notNull().default("Other"),
    frequency: text("frequency", { enum: ["weekly", "monthly", "yearly"] })
      .notNull()
      .default("monthly"),
    nextDate: text("next_date")
      .notNull()
      .default(sql`(date('now'))`),
    active: integer("active").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_recurring_user").on(table.userId)]
);

export const automationRules = sqliteTable(
  "automation_rules",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    triggerType: text("trigger_type", { enum: ["description_contains", "amount_above"] })
      .notNull()
      .default("description_contains"),
    triggerValue: text("trigger_value").notNull(),
    actionType: text("action_type", { enum: ["set_category", "flag_tax"] })
      .notNull()
      .default("set_category"),
    actionValue: text("action_value").notNull(),
    active: integer("active").notNull().default(1),
    priority: integer("priority").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_automation_rules_user").on(table.userId)]
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["info", "warning", "success", "error"] })
      .notNull()
      .default("info"),
    title: text("title").notNull(),
    message: text("message").notNull(),
    read: integer("read").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_notifications_user_read").on(table.userId, table.read)]
);

export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_push_subs_user").on(table.userId)]
);

export const chatMessages = sqliteTable(
  "chat_messages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_chat_messages_user_session").on(table.userId, table.sessionId)]
);

export const vaultDocuments = sqliteTable(
  "vault_documents",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    documentType: text("document_type").notNull().default("receipt"),
    ocrText: text("ocr_text").notNull().default(""),
    driveFileId: text("drive_file_id"),
    linkedTransactionId: integer("linked_transaction_id").references(() => transactions.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_vault_documents_user").on(table.userId)]
);

export const taxDeductions = sqliteTable(
  "tax_deductions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: integer("transaction_id").references(() => transactions.id, {
      onDelete: "set null",
    }),
    taxYear: integer("tax_year").notNull(),
    deductionCategory: text("deduction_category").notNull(),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull().default("BDT"),
    status: text("status", { enum: ["pending", "verified", "dismissed"] })
      .notNull()
      .default("verified"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_tax_deductions_user_year").on(table.userId, table.taxYear)]
);

export const userAchievements = sqliteTable(
  "user_achievements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeKey: text("badge_key").notNull(),
    unlockedAt: text("unlocked_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_user_achievements_user").on(table.userId)]
);

export const roundUpSettings = sqliteTable(
  "round_up_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    enabled: integer("enabled").notNull().default(1),
    roundingTierMinor: integer("rounding_tier_minor").notNull().default(1000),
    multiplierBps: integer("multiplier_bps").notNull().default(100),
    targetGoalId: integer("target_goal_id").references(() => savingsGoals.id, {
      onDelete: "set null",
    }),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_round_up_user").on(table.userId)]
);

export const bankImportBatches = sqliteTable(
  "bank_import_batches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bankName: text("bank_name").notNull(),
    fileName: text("file_name").notNull(),
    totalRows: integer("total_rows").notNull().default(0),
    importedRows: integer("imported_rows").notNull().default(0),
    status: text("status").notNull().default("completed"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_import_batches_user").on(table.userId)]
);

export const bankImportQueue = sqliteTable(
  "bank_import_queue",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    batchId: integer("batch_id").references(() => bankImportBatches.id, { onDelete: "cascade" }),
    rowJson: text("row_json").notNull(),
    possibleMatchTransactionId: integer("possible_match_transaction_id").references(
      () => transactions.id,
      { onDelete: "set null" }
    ),
    resolution: text("resolution", { enum: ["pending", "kept_both", "merged", "discarded"] })
      .notNull()
      .default("pending"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_import_queue_user").on(table.userId, table.resolution)]
);

export const financialSnapshots = sqliteTable(
  "financial_snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    shareToken: text("share_token").notNull().unique(),
    payloadJson: text("payload_json").notNull(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_snapshots_user").on(table.userId)]
);
