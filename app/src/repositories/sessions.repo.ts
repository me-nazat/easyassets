import { and, desc, eq, gt, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  loginActivity,
  userPasskeys,
  userSessions,
  webauthnChallenges,
} from "@/db/schema";

export async function createSessionRecord(input: {
  userId: number;
  tokenHash: string;
  expiresAt: string;
  deviceFingerprint: string;
  deviceName: string;
  ipAddress: string;
  userAgent: string;
  rememberMe?: boolean;
}) {
  const db = getDb();
  const rows = await db
    .insert(userSessions)
    .values({
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revoked: 0,
      deviceFingerprint: input.deviceFingerprint,
      deviceName: input.deviceName,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent.slice(0, 300),
      lastUsedAt: new Date().toISOString(),
      rememberMe: input.rememberMe ? 1 : 0,
    })
    .returning();
  return rows[0];
}

export async function findActiveSessionByTokenHash(tokenHash: string) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const rows = await db
    .select()
    .from(userSessions)
    .where(
      and(
        eq(userSessions.tokenHash, tokenHash),
        eq(userSessions.revoked, 0),
        gt(userSessions.expiresAt, nowIso)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findActiveSessionByIdForUser(sessionId: number, userId: number) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const rows = await db
    .select()
    .from(userSessions)
    .where(
      and(
        eq(userSessions.id, sessionId),
        eq(userSessions.userId, userId),
        eq(userSessions.revoked, 0),
        gt(userSessions.expiresAt, nowIso)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function rotateSessionToken(
  sessionId: number,
  userId: number,
  nextTokenHash: string,
  nextExpiresAt: string
) {
  const db = getDb();
  const rows = await db
    .update(userSessions)
    .set({
      tokenHash: nextTokenHash,
      expiresAt: nextExpiresAt,
      lastUsedAt: new Date().toISOString(),
    })
    .where(and(eq(userSessions.id, sessionId), eq(userSessions.userId, userId)))
    .returning();
  return rows[0] ?? null;
}

export async function listSessionsForUser(userId: number) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  return db
    .select()
    .from(userSessions)
    .where(
      and(
        eq(userSessions.userId, userId),
        eq(userSessions.revoked, 0),
        gt(userSessions.expiresAt, nowIso)
      )
    )
    .orderBy(desc(userSessions.id));
}

export async function revokeSessionForUser(sessionId: number, userId: number) {
  const db = getDb();
  await db
    .update(userSessions)
    .set({ revoked: 1 })
    .where(and(eq(userSessions.id, sessionId), eq(userSessions.userId, userId)));
}

export async function revokeOtherSessionsForUser(userId: number, keepSessionId: number) {
  const db = getDb();
  await db
    .update(userSessions)
    .set({ revoked: 1 })
    .where(and(eq(userSessions.userId, userId), ne(userSessions.id, keepSessionId)));
}

export async function revokeAllSessionsForUser(userId: number) {
  const db = getDb();
  await db.update(userSessions).set({ revoked: 1 }).where(eq(userSessions.userId, userId));
}

export async function insertLoginActivity(input: {
  userId: number;
  email: string;
  success: boolean;
  ipAddress: string;
  userAgent: string;
  reason?: string;
}) {
  const db = getDb();
  await db.insert(loginActivity).values({
    userId: input.userId,
    email: input.email,
    success: input.success ? 1 : 0,
    ipAddress: input.ipAddress.slice(0, 64),
    userAgent: input.userAgent.slice(0, 300),
    reason: input.reason ?? null,
  });
}

export async function listLoginActivityForUser(userId: number, limit = 15) {
  const db = getDb();
  return db
    .select()
    .from(loginActivity)
    .where(eq(loginActivity.userId, userId))
    .orderBy(desc(loginActivity.id))
    .limit(limit);
}

export async function saveWebAuthnChallenge(input: {
  userId: number | null;
  challenge: string;
  purpose: "register" | "login";
}) {
  const db = getDb();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  await db.insert(webauthnChallenges).values({
    userId: input.userId,
    challenge: input.challenge,
    purpose: input.purpose,
    expiresAt,
  });
}

export async function consumeWebAuthnChallenge(
  challenge: string,
  purpose: "register" | "login",
  userId?: number | null
) {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const conditions = [
    eq(webauthnChallenges.challenge, challenge),
    eq(webauthnChallenges.purpose, purpose),
    gt(webauthnChallenges.expiresAt, nowIso),
  ];
  if (typeof userId === "number") {
    conditions.push(eq(webauthnChallenges.userId, userId));
  }
  const rows = await db
    .select()
    .from(webauthnChallenges)
    .where(and(...conditions))
    .limit(1);
  if (!rows[0]) return null;
  await db.delete(webauthnChallenges).where(eq(webauthnChallenges.id, rows[0].id));
  return rows[0];
}

export async function createPasskeyRecord(input: {
  userId: number;
  name: string;
  credentialId: string;
  publicKey: string;
  signCount: number;
  algorithm: number;
  transports?: string[];
}) {
  const db = getDb();
  const rows = await db
    .insert(userPasskeys)
    .values({
      userId: input.userId,
      name: input.name,
      credentialId: input.credentialId,
      publicKey: input.publicKey,
      signCount: input.signCount,
      algorithm: input.algorithm,
      transports: input.transports ? JSON.stringify(input.transports) : null,
      active: 1,
    })
    .returning();
  return rows[0];
}

export async function listPasskeysForUser(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(userPasskeys)
    .where(and(eq(userPasskeys.userId, userId), eq(userPasskeys.active, 1)))
    .orderBy(desc(userPasskeys.id));
}

export async function findPasskeyByCredentialId(credentialId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(userPasskeys)
    .where(and(eq(userPasskeys.credentialId, credentialId), eq(userPasskeys.active, 1)))
    .limit(1);
  return rows[0] ?? null;
}

export async function updatePasskeyCounter(passkeyId: number, userId: number, nextCount: number) {
  const db = getDb();
  await db
    .update(userPasskeys)
    .set({ signCount: nextCount, lastUsedAt: new Date().toISOString() })
    .where(and(eq(userPasskeys.id, passkeyId), eq(userPasskeys.userId, userId)));
}

export async function deletePasskeyForUser(passkeyId: number, userId: number) {
  const db = getDb();
  await db
    .delete(userPasskeys)
    .where(and(eq(userPasskeys.id, passkeyId), eq(userPasskeys.userId, userId)));
}
