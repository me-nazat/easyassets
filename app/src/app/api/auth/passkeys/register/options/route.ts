import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { startPasskeyRegistration } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const origin = req.headers.get("origin") || undefined;
    const options = await startPasskeyRegistration(ctx.user, origin);
    return apiSuccess(options);
  } catch (err) {
    return handleRouteError(err);
  }
}
