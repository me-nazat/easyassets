import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { parseJsonBody } from "@/lib/validation";
import {
  findTourByInviteCode,
  linkTourParticipantToUser,
  listTourParticipants,
} from "@/repositories/collaboration.repo";

const joinSchema = z.object({
  code: z.string().trim().min(4),
  participantId: z.number().int().positive().optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const code = new URL(req.url).searchParams.get("code") || "";
    const tour = await findTourByInviteCode(code);
    if (!tour) return apiError(404, "TOUR_NOT_FOUND", "Invite code not recognized.");
    const participants = await listTourParticipants(tour.id);
    return apiSuccess({ tour, participants });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await parseJsonBody(req, joinSchema);
    const tour = await findTourByInviteCode(body.code);
    if (!tour) return apiError(404, "TOUR_NOT_FOUND", "Invite code not recognized.");
    if (body.participantId) {
      await linkTourParticipantToUser(body.participantId, tour.id, ctx.user.id);
    }
    return apiSuccess({ joined: true, tourId: tour.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
