import crypto from "node:crypto";
import { z } from "zod";

const DISALLOWED_JWT_DEFAULTS = new Set([
  "easyassets-default-secret-dev-only-not-for-production",
  "easyassets-test-secret-key-32chars-long-minimum!",
  "change-me-in-production",
]);

const DISALLOWED_ENC_DEFAULTS = new Set([
  "easyassets-dev-encryption-key-not-for-production-use",
  "change-this-in-production",
]);

const envSchema = z.object({
  TURSO_DATABASE_URL: z.string().min(1, "TURSO_DATABASE_URL is required"),
  TURSO_AUTH_TOKEN: z.string().min(1).optional(),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters")
    .refine(
      (v) => !DISALLOWED_JWT_DEFAULTS.has(v),
      "JWT_SECRET must not match a disallowed placeholder value"
    ),
  ENCRYPTION_MASTER_KEY: z
    .string()
    .min(32, "ENCRYPTION_MASTER_KEY must be at least 32 characters")
    .refine(
      (v) => !DISALLOWED_ENC_DEFAULTS.has(v),
      "ENCRYPTION_MASTER_KEY must not match a disallowed placeholder value"
    )
    .optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type ServerEnv = z.infer<typeof envSchema> & {
  ENCRYPTION_MASTER_KEY: string;
  AI_CONFIGURED: boolean;
};

const ephemeralTestKey =
  process.env.NODE_ENV === "test" ? crypto.randomBytes(32).toString("hex") : undefined;

function buildEnvInput(): Record<string, string | undefined> {
  const raw: Record<string, string | undefined> = {
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL?.trim() || undefined,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
    JWT_SECRET: process.env.JWT_SECRET?.trim() || undefined,
    ENCRYPTION_MASTER_KEY: process.env.ENCRYPTION_MASTER_KEY?.trim() || undefined,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim() || undefined,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY?.trim() || undefined,
    NODE_ENV: process.env.NODE_ENV || "development",
  };

  if (raw.NODE_ENV === "test") {
    raw.TURSO_DATABASE_URL = raw.TURSO_DATABASE_URL ?? "file::memory:";
    raw.JWT_SECRET = raw.JWT_SECRET ?? ephemeralTestKey;
  }

  return raw;
}

function validateServerEnv(): ServerEnv {
  const parsed = envSchema.safeParse(buildEnvInput());
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`EasyAssets environment validation failed:\n${details}`);
  }

  const data = parsed.data;
  const masterKey = data.ENCRYPTION_MASTER_KEY ?? data.JWT_SECRET;
  const aiConfigured = Boolean(data.GEMINI_API_KEY || data.OPENROUTER_API_KEY);

  return {
    ...data,
    ENCRYPTION_MASTER_KEY: masterKey,
    AI_CONFIGURED: aiConfigured,
  };
}

export const env: ServerEnv = validateServerEnv();

export function getPublicServiceStatus() {
  return {
    aiConfigured: env.AI_CONFIGURED,
    geminiConfigured: Boolean(env.GEMINI_API_KEY),
    openrouterConfigured: Boolean(env.OPENROUTER_API_KEY),
    redisConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    googleDriveConfigured: Boolean(
      process.env.GOOGLE_DRIVE_OAUTH_CLIENT_ID &&
        process.env.GOOGLE_DRIVE_OAUTH_CLIENT_SECRET &&
        process.env.GOOGLE_DRIVE_OAUTH_REFRESH_TOKEN
    ),
    webPushConfigured: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
  };
}
