import { type NextRequest } from "next/server";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody, transactionCreateSchema } from "@/lib/validation";
import {
  createUserTransaction,
  listUserTransactions,
} from "@/services/transactions.service";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const url = new URL(req.url);
    const typeParam = url.searchParams.get("type");
    const type =
      typeParam === "expense" || typeParam === "earning" || typeParam === "transfer"
        ? typeParam
        : undefined;
    const accountIdParam = url.searchParams.get("accountId");

    const rows = await listUserTransactions(ctx.user.id, {
      startDate: url.searchParams.get("startDate") || undefined,
      endDate: url.searchParams.get("endDate") || undefined,
      category: url.searchParams.get("category") || undefined,
      type,
      accountId: accountIdParam ? Number(accountIdParam) : undefined,
    });

    return apiSuccess({ transactions: rows });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, transactionCreateSchema);
    const created = await createUserTransaction({
      userId: ctx.user.id,
      actorEmail: ctx.user.email,
      ...body,
      ...meta,
    });
    return apiSuccess({ transaction: created }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
