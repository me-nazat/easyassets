import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const AUDIT_ACTIONS = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "LOGIN",
  "LOGOUT",
  "LOGIN_FAILED",
  "PASSWORD_CHANGE",
  "2FA_ENABLE",
  "2FA_DISABLE",
  "PASSKEY_REGISTER",
  "PASSKEY_DELETE",
  "PASSKEY_AUTHENTICATE",
  "SESSION_REVOKE",
  "EXPORT_DATA",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    beforeHash: text("before_hash").notNull(),
    afterHash: text("after_hash").notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    ipAddress: text("ip_address").notNull().default("unknown"),
    userAgent: text("user_agent").notNull().default("unknown"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_audit_logs_user_created").on(table.userId, table.createdAt),
    index("idx_audit_logs_entity").on(table.userId, table.entityType, table.entityId),
  ]
);

export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
