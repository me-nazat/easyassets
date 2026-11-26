import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { BADGE_CATALOG, computeUserTier } from "@/lib/badges";
import { listAchievementsForUser } from "@/repositories/planning.repo";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const unlocked = await listAchievementsForUser(ctx.user.id);
    const unlockedMap = new Map(unlocked.map((u) => [u.badgeKey, u.unlockedAt]));

    return apiSuccess({
      tier: computeUserTier(unlocked.length),
      unlockedCount: unlocked.length,
      totalCount: BADGE_CATALOG.length,
      badges: BADGE_CATALOG.map((b) => ({
        ...b,
        unlocked: unlockedMap.has(b.key),
        unlockedAt: unlockedMap.get(b.key) ?? null,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
