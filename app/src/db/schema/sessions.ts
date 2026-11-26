import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { users } from "./users";

export const userSessions = sqliteTable(
  "user_sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: text("expires_at").notNull(),
    revoked: integer("revoked").notNull().default(0),
    deviceFingerprint: text("device_fingerprint"),
    deviceName: text("device_name"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    lastUsedAt: text("last_used_at"),
    rememberMe: integer("remember_me").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [
    index("idx_user_sessions_user").on(table.userId),
    index("idx_user_sessions_expires").on(table.expiresAt),
  ]
);

export const userPasskeys = sqliteTable(
  "user_passkeys",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull().default("Passkey"),
    credentialId: text("credential_id").notNull().unique(),
    publicKey: text("public_key").notNull(),
    signCount: integer("sign_count").notNull().default(0),
    algorithm: integer("algorithm").notNull().default(-7),
    transports: text("transports"),
    active: integer("active").notNull().default(1),
    lastUsedAt: text("last_used_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_user_passkeys_user").on(table.userId)]
);

export const webauthnChallenges = sqliteTable(
  "webauthn_challenges",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    challenge: text("challenge").notNull().unique(),
    purpose: text("purpose", { enum: ["register", "login"] }).notNull(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_webauthn_challenges_user").on(table.userId)]
);

export const loginActivity = sqliteTable(
  "login_activity",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    success: integer("success").notNull().default(1),
    ipAddress: text("ip_address").notNull(),
    userAgent: text("user_agent").notNull(),
    reason: text("reason"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ','now'))`),
  },
  (table) => [index("idx_login_activity_user").on(table.userId, table.createdAt)]
);

export type UserSession = typeof userSessions.$inferSelect;
export type NewUserSession = typeof userSessions.$inferInsert;
export type UserPasskey = typeof userPasskeys.$inferSelect;
export type NewUserPasskey = typeof userPasskeys.$inferInsert;
export type LoginActivityRow = typeof loginActivity.$inferSelect;
