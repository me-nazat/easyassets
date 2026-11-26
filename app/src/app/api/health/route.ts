import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { getPublicServiceStatus } from "@/lib/env";
import { apiError, apiSuccess } from "@/lib/api-errors";

export async function GET() {
  try {
    const db = getDb();
    await db.run(sql`SELECT 1`);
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
