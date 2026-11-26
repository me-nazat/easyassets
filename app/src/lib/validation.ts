import { z } from "zod";
import { type NextRequest } from "next/server";
import { ApiError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

export async function parseJsonBody<T extends z.ZodTypeAny>(
  req: NextRequest,
  schema: T
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "Invalid request input.", parsed.error.issues);
  }
  return parsed.data;
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  locale: z.enum(["en", "bn"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  totpCode: z.string().trim().optional(),
  rememberMe: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const transactionCreateSchema = z.object({
  type: z.enum(["expense", "earning", "transfer"]),
  amount: z.number().positive().max(999_999_999),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  category: z.string().trim().min(1).max(64).default("Other"),
  description: z.string().trim().max(500).default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  accountId: z.number().int().positive().nullable().optional(),
  toAccountId: z.number().int().positive().nullable().optional(),
  taxSuggested: z.boolean().optional(),
});

export const budgetUpsertSchema = z.object({
  category: z.string().trim().min(1).max(64),
  limit: z.number().positive().max(999_999_999),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  periodType: z.enum(["monthly", "weekly", "biweekly", "custom"]).optional(),
  rolloverEnabled: z.boolean().optional(),
});

export const accountCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["cash", "bank", "card", "mobile_wallet", "investment", "other"]),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  openingBalance: z.number().min(-999_999_999).max(999_999_999).default(0),
  colorTag: z.string().trim().max(32).optional(),
});
