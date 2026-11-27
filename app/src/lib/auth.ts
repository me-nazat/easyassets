import crypto from "node:crypto";
import { cookies } from "next/headers";
import { type NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api-errors";
import { sha256Hex } from "@/lib/crypto";
import { getRedisClient } from "@/lib/redis";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { findUserById } from "@/repositories/users.repo";
import { findActiveSessionByIdForUser } from "@/repositories/sessions.repo";
import type { User } from "@/db/schema";

export const ACCESS_COOKIE = "ea_access";
export const REFRESH_COOKIE = "ea_refresh";
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_DAYS = 7;
export const REMEMBER_REFRESH_TTL_DAYS = 30;

function getJwtKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

export interface AccessTokenClaims {
  sub: string;
  sid: number;
  email: string;
}

export async function signAccessToken(claims: {
  userId: number;
  sessionId: number;
  email: string;
}): Promise<string> {
  return new SignJWT({ sid: claims.sessionId, email: claims.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(claims.userId))
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(getJwtKey());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    if (!payload.sub || typeof payload.sid !== "number" || typeof payload.email !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

export function generateRefreshToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(48).toString("base64url");
  return { raw, hash: sha256Hex(raw) };
}

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function isSessionRevokedInRedis(sessionId: number): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) return false;
  try {
    const val = await redis.get<string>(`ea:revoked_session:${sessionId}`);
    return val === "1";
  } catch {
    return false;
  }
}

export async function markSessionRevokedInRedis(sessionId: number): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    await redis.set(`ea:revoked_session:${sessionId}`, "1", { ex: 60 * 60 * 24 * 30 });
  } catch {
    // Non-fatal; DB revocation remains authoritative
  }
}

export interface AuthContext {
  user: User;
  sessionId: number;
}

export async function authenticateRequest(req?: NextRequest): Promise<AuthContext | null> {
  let token: string | undefined;
  if (req) {
    token = req.cookies.get(ACCESS_COOKIE)?.value;
    if (!token) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.slice(7).trim();
      }
    }
  } else {
    const store = await cookies();
    token = store.get(ACCESS_COOKIE)?.value;
  }

  if (!token) return null;
  const claims = await verifyAccessToken(token);
  if (!claims) return null;

  if (await isSessionRevokedInRedis(claims.sid)) {
    return null;
  }

  const userId = Number(claims.sub);
  if (!Number.isInteger(userId) || userId <= 0) return null;

  const [user, session] = await Promise.all([
    findUserById(userId),
    findActiveSessionByIdForUser(claims.sid, userId),
  ]);

  if (!user || !session) return null;
  return { user, sessionId: session.id };
}

const AI_COST_PATHS = new Set([
  "/api/chat",
  "/api/chat/confirm",
  "/api/transactions/nlp",
  "/api/transactions/scan",
  "/api/coach/insights",
  "/api/documents",
]);

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export async function requireAuth(req?: NextRequest): Promise<AuthContext> {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required.");
  }

  if (req) {
    const pathname = req.nextUrl?.pathname ?? new URL(req.url).pathname;
    if (AI_COST_PATHS.has(pathname)) {
      await enforceRateLimit(`ai:${pathname}:${ctx.user.id}`, 30, 60 * 1000);
    } else if (pathname === "/api/export") {
      await enforceRateLimit(`export:${ctx.user.id}`, 30, 60 * 1000);
    } else if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      await enforceRateLimit(`mut:${ctx.user.id}`, 120, 60 * 1000);
    }
  }

  return ctx;
}

export function extractRequestMeta(req: NextRequest): {
  ipAddress: string;
  userAgent: string;
  deviceName: string;
  deviceFingerprint: string;
} {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const ipAddress = (forwarded?.split(",")[0]?.trim() || realIp || "127.0.0.1").slice(0, 64);
  const userAgent = (req.headers.get("user-agent") || "Unknown Browser").slice(0, 300);

  let deviceName = "Desktop Browser";
  if (/iphone/i.test(userAgent)) deviceName = "iPhone";
  else if (/ipad/i.test(userAgent)) deviceName = "iPad";
  else if (/android/i.test(userAgent)) deviceName = "Android Device";
  else if (/macintosh|mac os/i.test(userAgent)) deviceName = "Mac Browser";
  else if (/windows/i.test(userAgent)) deviceName = "Windows Browser";
  else if (/linux/i.test(userAgent)) deviceName = "Linux Browser";

  if (/chrome/i.test(userAgent) && !/edg/i.test(userAgent)) deviceName = `Chrome on ${deviceName}`;
  else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) deviceName = `Safari on ${deviceName}`;
  else if (/firefox/i.test(userAgent)) deviceName = `Firefox on ${deviceName}`;
  else if (/edg/i.test(userAgent)) deviceName = `Edge on ${deviceName}`;

  const deviceFingerprint = sha256Hex(`${userAgent}:${ipAddress.split(".").slice(0, 2).join(".")}`).slice(0, 24);

  return { ipAddress, userAgent, deviceName, deviceFingerprint };
}
