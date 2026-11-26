import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, type AuditAction } from "@/db/schema";
import { hashSnapshot } from "@/lib/crypto";

export async function pingDb(): Promise<void> {
  const db = getDb();
  await db.run(sql`SELECT 1`);
}

export async function insertAuditLog(input: {
  userId: number;
  actor: string;
  action: AuditAction;
  entityType: string;
  entityId: string | number;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
  userAgent?: string;
}) {
  const db = getDb();
  await db.insert(auditLogs).values({
    userId: input.userId,
    actor: input.actor,
    action: input.action,
    entityType: input.entityType,
    entityId: String(input.entityId),
    beforeHash: hashSnapshot(input.oldValue ?? null),
    afterHash: hashSnapshot(input.newValue ?? null),
    oldValue: input.oldValue !== undefined ? JSON.stringify(input.oldValue) : null,
    newValue: input.newValue !== undefined ? JSON.stringify(input.newValue) : null,
    ipAddress: (input.ipAddress ?? "unknown").slice(0, 64),
    userAgent: (input.userAgent ?? "unknown").slice(0, 300),
  });
}

export async function listAuditLogsForUser(userId: number, limit = 50) {
  const db = getDb();
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy(desc(auditLogs.id))
    .limit(limit);
}
