import { getPublicServiceStatus } from "@/lib/env";
import { apiError, apiSuccess } from "@/lib/api-errors";
import { pingDb } from "@/repositories/audit.repo";

export async function GET() {
  try {
    await pingDb();
    return apiSuccess({
      status: "healthy",
      service: "easyassets",
      timestamp: new Date().toISOString(),
      capabilities: getPublicServiceStatus(),
    });
  } catch {
    return apiError(503, "DB_UNAVAILABLE", "Database health check failed.");
  }
}
