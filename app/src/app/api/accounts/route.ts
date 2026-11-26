import { type NextRequest } from "next/server";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { toMinorUnits } from "@/lib/currency";
import { accountCreateSchema, parseJsonBody } from "@/lib/validation";
import { createAccountRecord, listAccountsForUser } from "@/repositories/accounts.repo";
import { insertAuditLog } from "@/repositories/audit.repo";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const rows = await listAccountsForUser(ctx.user.id);
    return apiSuccess({
      accounts: rows.map((a) => ({
        ...a,
        openingBalance: a.openingBalanceMinor / 100,
        currentBalance: a.currentBalanceMinor / 100,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, accountCreateSchema);
    const created = await createAccountRecord({
      userId: ctx.user.id,
      name: body.name,
      type: body.type,
      currency: body.currency,
      openingBalanceMinor: toMinorUnits(body.openingBalance),
      colorTag: body.colorTag,
    });
    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "CREATE",
      entityType: "account",
      entityId: created.id,
      newValue: created,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    return apiSuccess(
      {
        account: {
          ...created,
          openingBalance: created.openingBalanceMinor / 100,
          currentBalance: created.currentBalanceMinor / 100,
        },
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
