import crypto from "node:crypto";
import QRCode from "qrcode";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { ApiError } from "@/lib/api-errors";
import {
  ACCESS_TTL_SECONDS,
  REMEMBER_REFRESH_TTL_DAYS,
  REFRESH_TTL_DAYS,
  generateRefreshToken,
  markSessionRevokedInRedis,
  signAccessToken,
} from "@/lib/auth";
import {
  constantTimeEqual,
  decryptField,
  encryptField,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/lib/crypto";
import {
  clearAuthFailures,
  getLockoutStatus,
  recordAuthFailure,
} from "@/lib/security/account-lockout";
import { buildTotpUri, generateTotpSecret, verifyTotpToken } from "@/lib/totp";
import type { PublicUser } from "@/lib/types";
import type { User } from "@/db/schema";
import { createAccountRecord } from "@/repositories/accounts.repo";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  consumeWebAuthnChallenge,
  createPasskeyRecord,
  createSessionRecord,
  deletePasskeyForUser,
  findActiveSessionByTokenHash,
  findPasskeyByCredentialId,
  insertLoginActivity,
  listLoginActivityForUser,
  listPasskeysForUser,
  listSessionsForUser,
  revokeAllSessionsForUser,
  revokeOtherSessionsForUser,
  revokeSessionForUser,
  rotateSessionToken,
  saveWebAuthnChallenge,
  updatePasskeyCounter,
} from "@/repositories/sessions.repo";
import { unlockAchievementForUser } from "@/repositories/planning.repo";
import { createUserRecord, findUserByEmail, findUserById, updateUserById } from "@/repositories/users.repo";

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    currency: user.currency,
    locale: user.locale,
    theme: user.theme,
    privacyMode: user.privacyMode === 1,
    notifyBudget: user.notifyBudget === 1,
    notifyOverspend: user.notifyOverspend === 1,
    totpEnabled: user.totpEnabled === 1,
    benchmarkOptIn: user.benchmarkOptIn === 1,
    demographicAgeTier: user.demographicAgeTier,
    demographicRegion: user.demographicRegion,
    dashboardLayout: user.dashboardLayout,
    createdAt: user.createdAt,
  };
}

export interface IssuedAuthTokens {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  accessMaxAge: number;
  refreshMaxAge: number;
  sessionId: number;
}

async function issueSessionForUser(input: {
  user: User;
  ipAddress: string;
  userAgent: string;
  deviceName: string;
  deviceFingerprint: string;
  rememberMe?: boolean;
}): Promise<IssuedAuthTokens> {
  const { raw: refreshToken, hash: tokenHash } = generateRefreshToken();
  const ttlDays = input.rememberMe ? REMEMBER_REFRESH_TTL_DAYS : REFRESH_TTL_DAYS;
  const refreshMaxAge = ttlDays * 24 * 60 * 60;
  const expiresAt = new Date(Date.now() + refreshMaxAge * 1000).toISOString();

  const session = await createSessionRecord({
    userId: input.user.id,
    tokenHash,
    expiresAt,
    deviceFingerprint: input.deviceFingerprint,
    deviceName: input.deviceName,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    rememberMe: input.rememberMe,
  });

  const accessToken = await signAccessToken({
    userId: input.user.id,
    sessionId: session.id,
    email: input.user.email,
  });

  return {
    user: toPublicUser(input.user),
    accessToken,
    refreshToken,
    accessMaxAge: ACCESS_TTL_SECONDS,
    refreshMaxAge,
    sessionId: session.id,
  };
}

export async function registerUserAccount(input: {
  name: string;
  email: string;
  password: string;
  currency?: string;
  locale?: "en" | "bn";
  ipAddress: string;
  userAgent: string;
  deviceName: string;
  deviceFingerprint: string;
}): Promise<IssuedAuthTokens> {
  const email = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new ApiError(409, "EMAIL_EXISTS", "An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  const currency = input.currency ?? "BDT";
  const user = await createUserRecord({
    name: input.name,
    email,
    passwordHash,
    currency,
    locale: input.locale ?? "en",
  });

  await Promise.all([
    createAccountRecord({
      userId: user.id,
      name: "Primary Cash Wallet",
      type: "cash",
      currency,
      openingBalanceMinor: 0,
      colorTag: "#10b981",
    }),
    createAccountRecord({
      userId: user.id,
      name: "Main Bank Account",
      type: "bank",
      currency,
      openingBalanceMinor: 0,
      colorTag: "#136dec",
    }),
  ]);

  const issued = await issueSessionForUser({
    user,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    deviceName: input.deviceName,
    deviceFingerprint: input.deviceFingerprint,
  });

  await Promise.all([
    insertLoginActivity({
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      reason: "register",
    }),
    insertAuditLog({
      userId: user.id,
      actor: user.email,
      action: "CREATE",
      entityType: "user",
      entityId: user.id,
      oldValue: null,
      newValue: { id: user.id, email: user.email, currency },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    }),
  ]);

  return issued;
}

export async function loginUserAccount(input: {
  email: string;
  password: string;
  totpCode?: string;
  rememberMe?: boolean;
  ipAddress: string;
  userAgent: string;
  deviceName: string;
  deviceFingerprint: string;
}): Promise<IssuedAuthTokens> {
  const email = input.email.trim().toLowerCase();
  const lock = getLockoutStatus(email);
  if (lock.locked) {
    throw new ApiError(
      423,
      "ACCOUNT_LOCKED",
      `Too many failed attempts. Try again in ${Math.ceil(lock.retryAfterSeconds / 60)} minute(s).`
    );
  }

  const user = await findUserByEmail(email);
  const passwordValid = user ? await verifyPassword(input.password, user.passwordHash) : false;

  if (!user || !passwordValid) {
    recordAuthFailure(email);
    if (user) {
      await Promise.all([
        insertLoginActivity({
          userId: user.id,
          email,
          success: false,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
          reason: "invalid_credentials",
        }),
        insertAuditLog({
          userId: user.id,
          actor: email,
          action: "LOGIN_FAILED",
          entityType: "session",
          entityId: user.id,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        }),
      ]);
    }
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  if (user.totpEnabled === 1) {
    if (!input.totpCode) {
      throw new ApiError(403, "TOTP_REQUIRED", "Two-factor verification code required.");
    }
    const secret = user.totpSecret ? decryptField(user.totpSecret) : "";
    let verified = secret ? verifyTotpToken(secret, input.totpCode) : false;

    if (!verified && user.backupCodes) {
      const hashedList = JSON.parse(user.backupCodes) as string[];
      const candidateHash = sha256Hex(input.totpCode.trim().toUpperCase());
      const matchIdx = hashedList.findIndex((h) => constantTimeEqual(h, candidateHash));
      if (matchIdx >= 0) {
        verified = true;
        hashedList.splice(matchIdx, 1);
        await updateUserById(user.id, { backupCodes: JSON.stringify(hashedList) });
      }
    }

    if (!verified) {
      recordAuthFailure(email);
      throw new ApiError(401, "INVALID_TOTP", "Invalid verification code.");
    }
  }

  clearAuthFailures(email);
  const issued = await issueSessionForUser({
    user,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    deviceName: input.deviceName,
    deviceFingerprint: input.deviceFingerprint,
    rememberMe: input.rememberMe,
  });

  await Promise.all([
    insertLoginActivity({
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      reason: "password_login",
    }),
    insertAuditLog({
      userId: user.id,
      actor: user.email,
      action: "LOGIN",
      entityType: "session",
      entityId: issued.sessionId,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    }),
  ]);

  return issued;
}

export async function rotateRefreshSession(rawRefreshToken: string): Promise<IssuedAuthTokens> {
  const tokenHash = sha256Hex(rawRefreshToken);
  const session = await findActiveSessionByTokenHash(tokenHash);
  if (!session) {
    throw new ApiError(401, "INVALID_REFRESH", "Session expired or revoked.");
  }

  const user = await findUserById(session.userId);
  if (!user) {
    await revokeSessionForUser(session.id, session.userId);
    throw new ApiError(401, "INVALID_REFRESH", "Account unavailable.");
  }

  const { raw: nextRefresh, hash: nextHash } = generateRefreshToken();
  const ttlDays = session.rememberMe === 1 ? REMEMBER_REFRESH_TTL_DAYS : REFRESH_TTL_DAYS;
  const refreshMaxAge = ttlDays * 24 * 60 * 60;
  const nextExpiresAt = new Date(Date.now() + refreshMaxAge * 1000).toISOString();

  await rotateSessionToken(session.id, user.id, nextHash, nextExpiresAt);

  const accessToken = await signAccessToken({
    userId: user.id,
    sessionId: session.id,
    email: user.email,
  });

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: nextRefresh,
    accessMaxAge: ACCESS_TTL_SECONDS,
    refreshMaxAge,
    sessionId: session.id,
  };
}

export async function logoutSession(userId: number, sessionId: number, email: string, ip: string, ua: string) {
  await Promise.all([
    revokeSessionForUser(sessionId, userId),
    markSessionRevokedInRedis(sessionId),
    insertAuditLog({
      userId,
      actor: email,
      action: "LOGOUT",
      entityType: "session",
      entityId: sessionId,
      ipAddress: ip,
      userAgent: ua,
    }),
  ]);
}

export async function changeUserPassword(input: {
  user: User;
  currentPassword: string;
  newPassword: string;
  ipAddress: string;
  userAgent: string;
}) {
  const valid = await verifyPassword(input.currentPassword, input.user.passwordHash);
  if (!valid) {
    throw new ApiError(401, "INVALID_PASSWORD", "Current password is incorrect.");
  }

  const nextHash = await hashPassword(input.newPassword);
  await updateUserById(input.user.id, {
    passwordHash: nextHash,
    passwordUpdatedAt: new Date().toISOString(),
  });
  await revokeAllSessionsForUser(input.user.id);

  await insertAuditLog({
    userId: input.user.id,
    actor: input.user.email,
    action: "PASSWORD_CHANGE",
    entityType: "user",
    entityId: input.user.id,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
}

export async function beginTwoFactorSetup(user: User) {
  const { base32, uri } = generateTotpSecret(user.email);
  const qrDataUrl = await QRCode.toDataURL(uri, { width: 220, margin: 2 });
  await updateUserById(user.id, {
    totpSecret: encryptField(base32),
    totpEnabled: 0,
  });
  return { secret: base32, otpauthUri: uri, qrDataUrl };
}

export async function enableTwoFactor(user: User, code: string, ip: string, ua: string) {
  if (!user.totpSecret) {
    throw new ApiError(400, "TOTP_NOT_INITIALIZED", "Start 2FA setup before verifying.");
  }
  const base32 = decryptField(user.totpSecret);
  if (!verifyTotpToken(base32, code)) {
    throw new ApiError(400, "INVALID_TOTP", "Verification code did not match.");
  }

  const recoveryCodes = Array.from({ length: 8 }, () =>
    `${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
  );
  const hashedCodes = recoveryCodes.map((c) => sha256Hex(c));

  const updated = await updateUserById(user.id, {
    totpEnabled: 1,
    backupCodes: JSON.stringify(hashedCodes),
  });

  await Promise.all([
    unlockAchievementForUser(user.id, "security_2fa"),
    insertAuditLog({
      userId: user.id,
      actor: user.email,
      action: "2FA_ENABLE",
      entityType: "user",
      entityId: user.id,
      ipAddress: ip,
      userAgent: ua,
    }),
  ]);

  return {
    user: toPublicUser(updated!),
    recoveryCodes,
    otpauthUri: buildTotpUri(user.email, base32),
  };
}

export async function disableTwoFactor(user: User, code: string | undefined, ip: string, ua: string) {
  if (user.totpEnabled === 1 && user.totpSecret) {
    const secret = decryptField(user.totpSecret);
    if (!code || !verifyTotpToken(secret, code)) {
      throw new ApiError(400, "INVALID_TOTP", "Provide your current 6-digit authenticator code.");
    }
  }
  const updated = await updateUserById(user.id, {
    totpEnabled: 0,
    totpSecret: null,
    backupCodes: null,
  });
  await insertAuditLog({
    userId: user.id,
    actor: user.email,
    action: "2FA_DISABLE",
    entityType: "user",
    entityId: user.id,
    ipAddress: ip,
    userAgent: ua,
  });
  return toPublicUser(updated!);
}

export async function getUserSessionsAndActivity(userId: number, currentSessionId: number) {
  const [sessions, activity] = await Promise.all([
    listSessionsForUser(userId),
    listLoginActivityForUser(userId, 15),
  ]);
  return {
    sessions: sessions.map((s) => ({
      id: s.id,
      deviceName: s.deviceName || "Browser Session",
      ipAddress: s.ipAddress || "unknown",
      lastUsedAt: s.lastUsedAt || s.createdAt,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      current: s.id === currentSessionId,
    })),
    activity,
  };
}

export async function revokeSingleSession(
  userId: number,
  targetSessionId: number,
  actorEmail: string,
  ip: string,
  ua: string
) {
  await Promise.all([
    revokeSessionForUser(targetSessionId, userId),
    markSessionRevokedInRedis(targetSessionId),
    insertAuditLog({
      userId,
      actor: actorEmail,
      action: "SESSION_REVOKE",
      entityType: "session",
      entityId: targetSessionId,
      ipAddress: ip,
      userAgent: ua,
    }),
  ]);
}

export async function revokeOtherUserSessions(
  userId: number,
  currentSessionId: number,
  actorEmail: string,
  ip: string,
  ua: string
) {
  await revokeOtherSessionsForUser(userId, currentSessionId);
  await insertAuditLog({
    userId,
    actor: actorEmail,
    action: "SESSION_REVOKE",
    entityType: "session",
    entityId: "all_other",
    ipAddress: ip,
    userAgent: ua,
  });
}

/* ── WebAuthn Passkeys ── */
function resolveWebAuthnConfig(originHeader?: string) {
  const fallbackOrigin = process.env.WEBAUTHN_ORIGIN || "http://localhost:3000";
  const origin = originHeader || fallbackOrigin;
  let rpID = process.env.WEBAUTHN_RP_ID || "localhost";
  try {
    rpID = process.env.WEBAUTHN_RP_ID || new URL(origin).hostname;
  } catch {
    rpID = "localhost";
  }
  const rpName = process.env.WEBAUTHN_RP_NAME || "EasyAssets";
  return { origin, rpID, rpName };
}

export async function startPasskeyRegistration(user: User, originHeader?: string) {
  const { rpID, rpName } = resolveWebAuthnConfig(originHeader);
  const existing = await listPasskeysForUser(user.id);

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: user.email,
    userDisplayName: user.name,
    userID: new TextEncoder().encode(String(user.id)),
    attestationType: "none",
    excludeCredentials: existing.map((pk) => ({
      id: pk.credentialId,
      transports: pk.transports
        ? (JSON.parse(pk.transports) as AuthenticatorTransportFuture[])
        : undefined,
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  await saveWebAuthnChallenge({
    userId: user.id,
    challenge: options.challenge,
    purpose: "register",
  });

  return options;
}

export async function finishPasskeyRegistration(input: {
  user: User;
  name: string;
  challenge: string;
  response: RegistrationResponseJSON;
  originHeader?: string;
  ipAddress: string;
  userAgent: string;
}) {
  const { origin, rpID } = resolveWebAuthnConfig(input.originHeader);
  const challengeRecord = await consumeWebAuthnChallenge(
    input.challenge,
    "register",
    input.user.id
  );
  if (!challengeRecord) {
    throw new ApiError(400, "CHALLENGE_EXPIRED", "Passkey registration challenge expired.");
  }

  const verification = await verifyRegistrationResponse({
    response: input.response,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new ApiError(400, "PASSKEY_VERIFY_FAILED", "Could not verify passkey attestation.");
  }

  const { credential } = verification.registrationInfo;
  const saved = await createPasskeyRecord({
    userId: input.user.id,
    name: input.name.trim() || "Passkey",
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    signCount: credential.counter,
    algorithm: -7,
    transports: credential.transports,
  });

  await Promise.all([
    unlockAchievementForUser(input.user.id, "passkey_ready"),
    insertAuditLog({
      userId: input.user.id,
      actor: input.user.email,
      action: "PASSKEY_REGISTER",
      entityType: "user",
      entityId: saved.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    }),
  ]);

  return saved;
}

export async function startPasskeyAuthentication(email?: string, originHeader?: string) {
  const { rpID } = resolveWebAuthnConfig(originHeader);
  let allowCredentials:
    | Array<{ id: string; transports?: AuthenticatorTransportFuture[] }>
    | undefined;
  let userId: number | null = null;

  if (email) {
    const user = await findUserByEmail(email);
    if (user) {
      userId = user.id;
      const pks = await listPasskeysForUser(user.id);
      allowCredentials = pks.map((pk) => ({
        id: pk.credentialId,
        transports: pk.transports
          ? (JSON.parse(pk.transports) as AuthenticatorTransportFuture[])
          : undefined,
      }));
    }
  }

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials,
    userVerification: "preferred",
  });

  await saveWebAuthnChallenge({
    userId,
    challenge: options.challenge,
    purpose: "login",
  });

  return options;
}

export async function finishPasskeyAuthentication(input: {
  challenge: string;
  response: AuthenticationResponseJSON;
  originHeader?: string;
  ipAddress: string;
  userAgent: string;
  deviceName: string;
  deviceFingerprint: string;
}): Promise<IssuedAuthTokens> {
  const { origin, rpID } = resolveWebAuthnConfig(input.originHeader);
  const challengeRecord = await consumeWebAuthnChallenge(input.challenge, "login");
  if (!challengeRecord) {
    throw new ApiError(400, "CHALLENGE_EXPIRED", "Passkey sign-in challenge expired.");
  }

  const passkey = await findPasskeyByCredentialId(input.response.id);
  if (!passkey) {
    throw new ApiError(401, "PASSKEY_UNKNOWN", "Passkey credential not recognized.");
  }

  const user = await findUserById(passkey.userId);
  if (!user) {
    throw new ApiError(401, "INVALID_USER", "Account unavailable.");
  }

  const verification = await verifyAuthenticationResponse({
    response: input.response,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
    credential: {
      id: passkey.credentialId,
      publicKey: new Uint8Array(Buffer.from(passkey.publicKey, "base64url")),
      counter: passkey.signCount,
      transports: passkey.transports
        ? (JSON.parse(passkey.transports) as AuthenticatorTransportFuture[])
        : undefined,
    },
  });

  if (!verification.verified) {
    throw new ApiError(401, "PASSKEY_FAILED", "Passkey signature verification failed.");
  }

  const newCounter = verification.authenticationInfo.newCounter;
  await updatePasskeyCounter(passkey.id, user.id, newCounter);

  const issued = await issueSessionForUser({
    user,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    deviceName: input.deviceName,
    deviceFingerprint: input.deviceFingerprint,
    rememberMe: true,
  });

  await Promise.all([
    insertLoginActivity({
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      reason: "passkey_login",
    }),
    insertAuditLog({
      userId: user.id,
      actor: user.email,
      action: "PASSKEY_AUTHENTICATE",
      entityType: "session",
      entityId: issued.sessionId,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    }),
  ]);

  return issued;
}

export async function removeUserPasskey(
  userId: number,
  passkeyId: number,
  email: string,
  ip: string,
  ua: string
) {
  await Promise.all([
    deletePasskeyForUser(passkeyId, userId),
    insertAuditLog({
      userId,
      actor: email,
      action: "PASSKEY_DELETE",
      entityType: "user",
      entityId: passkeyId,
      ipAddress: ip,
      userAgent: ua,
    }),
  ]);
}
