import { type NextRequest } from "next/server";
import { z } from "zod";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { parseJsonBody } from "@/lib/validation";
import {
  createImportBatchForUser,
  createImportQueueRowForUser,
  listImportBatchesForUser,
  listImportReviewQueueForUser,
  resolveImportQueueRowForUser,
} from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";
import { createUserTransaction } from "@/services/transactions.service";

const commitSchema = z.object({
  bankName: z.string().trim().min(1).max(80).default("Bank CSV"),
  fileName: z.string().trim().min(1).max(160).default("statement.csv"),
  currency: z.enum(SUPPORTED_CURRENCIES).default("BDT"),
  rows: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().trim().min(1).max(300),
        amount: z.number().positive(),
        type: z.enum(["expense", "earning"]).default("expense"),
        category: z.string().trim().default("Other"),
      })
    )
    .min(1)
    .max(500),
});

const resolveSchema = z.object({
  id: z.number().int().positive(),
  resolution: z.enum(["kept_both", "merged", "discarded"]),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const [batches, queue] = await Promise.all([
      listImportBatchesForUser(ctx.user.id),
      listImportReviewQueueForUser(ctx.user.id),
    ]);
    return apiSuccess({ batches, queue });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const body = await parseJsonBody(req, commitSchema);

    const existing = await listTransactionsForUser(ctx.user.id, { limit: 400 });
    const batch = await createImportBatchForUser({
      userId: ctx.user.id,
      bankName: body.bankName,
      fileName: body.fileName,
      totalRows: body.rows.length,
      importedRows: 0,
    });

    let importedCount = 0;
    let queuedCount = 0;

    for (const row of body.rows) {
      const duplicate = existing.find(
        (ex) =>
          ex.date === row.date &&
          Math.abs(ex.amountMajor - row.amount) < 0.01 &&
          ex.type === row.type
      );

      if (duplicate) {
        await createImportQueueRowForUser({
          userId: ctx.user.id,
          batchId: batch.id,
          rowJson: JSON.stringify(row),
          possibleMatchTransactionId: duplicate.id,
        });
        queuedCount++;
      } else {
        await createUserTransaction({
          userId: ctx.user.id,
          actorEmail: ctx.user.email,
          type: row.type,
          amount: row.amount,
          currency: body.currency,
          category: row.category,
          description: row.description,
          date: row.date,
          ...meta,
        });
        importedCount++;
      }
    }

    return apiSuccess({ batchId: batch.id, importedCount, queuedCount }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, resolveSchema);
    const resolved = await resolveImportQueueRowForUser(body.id, ctx.user.id, body.resolution);
    return apiSuccess({ resolved });
  } catch (err) {
    return handleRouteError(err);
  }
}
