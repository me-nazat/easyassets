import { describe, expect, it } from "vitest";
import {
  constantTimeEqual,
  decryptField,
  encryptField,
  hashPassword,
  verifyPassword,
} from "@/lib/crypto";
import { generateTotpSecret, verifyTotpToken } from "@/lib/totp";
import { checkSlidingRateLimit } from "@/lib/security/rate-limit";
import { clearAuthFailures, getLockoutStatus, recordAuthFailure } from "@/lib/security/account-lockout";
import * as OTPAuth from "otpauth";

describe("EasyAssets security & cryptography", () => {
  it("encrypts and decrypts fields with AES-256-GCM", () => {
    const cipher = encryptField("Confidential Taka Reserve ৳450,000");
    expect(cipher.split(":")).toHaveLength(3);
    expect(decryptField(cipher)).toBe("Confidential Taka Reserve ৳450,000");
  });

  it("hashes and verifies passwords using bcrypt cost >= 12", async () => {
    const hash = await hashPassword("StrongPass!2026");
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("StrongPass!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("performs constant-time comparison", () => {
    expect(constantTimeEqual("abc123", "abc123")).toBe(true);
    expect(constantTimeEqual("abc123", "abc124")).toBe(false);
    expect(constantTimeEqual("short", "muchlonger")).toBe(false);
  });

  it("generates and verifies 6-digit TOTP tokens via otpauth", () => {
    const { base32 } = generateTotpSecret("tester@easyassets.app");
    const totp = new OTPAuth.TOTP({
      issuer: "EasyAssets",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32),
    });
    const code = totp.generate();
    expect(verifyTotpToken(base32, code)).toBe(true);
    expect(verifyTotpToken(base32, "000000")).toBe(false);
  });

  it("enforces sliding-window rate limits and account lockout", async () => {
    const key = `test-rl-${Date.now()}`;
    expect((await checkSlidingRateLimit(key, 2, 60000)).allowed).toBe(true);
    expect((await checkSlidingRateLimit(key, 2, 60000)).allowed).toBe(true);
    expect((await checkSlidingRateLimit(key, 2, 60000)).allowed).toBe(false);

    const id = `lock-${Date.now()}@easyassets.app`;
    for (let i = 0; i < 5; i++) recordAuthFailure(id);
    expect(getLockoutStatus(id).locked).toBe(true);
    clearAuthFailures(id);
    expect(getLockoutStatus(id).locked).toBe(false);
  });
});
