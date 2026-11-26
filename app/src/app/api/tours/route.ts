import crypto from "node:crypto";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES, toMinorUnits } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createTourForUser,
  listToursForUser,
} from "@/repositories/collaboration.repo";

const tourCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  destination: z.string().trim().max(100).default(""),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  budget: z.number().min(0).default(0),
  participants: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listToursForUser(ctx.user.id);
    return apiSuccess({
      tours: rows.map((t) => ({ ...t, budget: t.budgetMinor / 100 })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, tourCreateSchema);
    const inviteCode = crypto.randomBytes(5).toString("hex").toUpperCase();
    const created = await createTourForUser({
      userId: ctx.user.id,
      name: body.name,
      destination: body.destination,
      currency: body.currency,
      inviteCode,
      budgetMinor: toMinorUnits(body.budget),
      participantNames: body.participants,
    });
    return apiSuccess({ tour: { ...created, budget: created.budgetMinor / 100 } }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
