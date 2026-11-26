import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError, apiSuccess, handleRouteError } from "@/lib/api-errors";
import { toMinorUnits } from "@/lib/currency";
import { solveMinimalSettlements } from "@/lib/finance-math";
import { broadcastTourEvent } from "@/lib/tour-sync";
import { parseJsonBody } from "@/lib/validation";
import {
  createTourChecklistItem,
  createTourItineraryItem,
  createTourSpending,
  findTourByIdForUser,
  listTourChecklist,
  listTourItinerary,
  listTourParticipants,
  listTourSpendings,
  toggleTourChecklistItem,
  updateTourItineraryItem,
} from "@/repositories/collaboration.repo";

const tourActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_spending"),
    paidByParticipantId: z.number().int().positive(),
    amount: z.number().positive(),
    category: z.string().trim().min(1).max(60).default("Travel"),
    description: z.string().trim().max(240).default(""),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    action: z.literal("add_itinerary"),
    day: z.number().int().min(1).max(60).default(1),
    groupTitle: z.string().trim().min(1).max(80).default("Day 1"),
    time: z.string().trim().min(1).max(20).default("09:00"),
    timeEnd: z.string().trim().max(20).nullable().optional(),
    title: z.string().trim().min(1).max(120),
    location: z.string().trim().max(120).default(""),
    type: z.string().trim().max(30).default("activity"),
    costDisplay: z.string().trim().max(40).default(""),
    notes: z.string().trim().max(400).default(""),
  }),
  z.object({
    action: z.literal("add_checklist"),
    name: z.string().trim().min(1).max(100),
    category: z.string().trim().min(1).max(50).default("Documents"),
    assignedTo: z.string().trim().min(1).max(60).default("Everyone"),
  }),
  z.object({
    action: z.literal("toggle_checklist"),
    itemId: z.number().int().positive(),
    completed: z.boolean(),
  }),
  z.object({
    action: z.literal("update_itinerary"),
    itemId: z.number().int().positive(),
    groupTitle: z.string().trim().min(1).max(80).optional(),
    time: z.string().trim().min(1).max(20).optional(),
    timeEnd: z.string().trim().max(20).nullable().optional(),
    title: z.string().trim().min(1).max(120).optional(),
    type: z.string().trim().max(30).optional(),
    costDisplay: z.string().trim().max(40).optional(),
  }),
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const { id } = await context.params;
    const tourId = Number(id);
    const tour = await findTourByIdForUser(tourId, ctx.user.id);
    if (!tour) return apiError(404, "NOT_FOUND", "Trip not found.");

    const [participants, spendings, itinerary, checklist] = await Promise.all([
      listTourParticipants(tourId),
      listTourSpendings(tourId, ctx.user.id),
      listTourItinerary(tourId, ctx.user.id),
      listTourChecklist(tourId, ctx.user.id),
    ]);

    const totalMinor = spendings.reduce((s, sp) => s + sp.amountMinor, 0);
    const perHead = participants.length > 0 ? totalMinor / 100 / participants.length : 0;
    const paidByMap = new Map<number, number>();
    for (const sp of spendings) {
      paidByMap.set(
        sp.paidByParticipantId,
        (paidByMap.get(sp.paidByParticipantId) ?? 0) + sp.amountMinor / 100
      );
    }

    const balances = participants.map((p) => {
      const paid = paidByMap.get(p.id) ?? 0;
      return {
        participantId: p.id,
        name: p.name,
        paid: Math.round(paid * 100) / 100,
        netPaid: Math.round((paid - perHead) * 100) / 100,
      };
    });

    const settlements = solveMinimalSettlements(balances);

    return apiSuccess({
      tour: { ...tour, budget: tour.budgetMinor / 100 },
      participants,
      spendings: spendings.map((s) => ({ ...s, amount: s.amountMinor / 100 })),
      itinerary,
      checklist: checklist.map((c) => ({ ...c, completed: c.completed === 1 })),
      balances,
      settlements,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuth(req);
    const { id } = await context.params;
    const tourId = Number(id);
    const tour = await findTourByIdForUser(tourId, ctx.user.id);
    if (!tour) return apiError(404, "NOT_FOUND", "Trip not found.");

    const body = await parseJsonBody(req, tourActionSchema);

    if (body.action === "add_spending") {
      const created = await createTourSpending({
        tourId,
        userId: ctx.user.id,
        paidByParticipantId: body.paidByParticipantId,
        amountMinor: toMinorUnits(body.amount),
        category: body.category,
        description: body.description,
        date: body.date,
        splitType: "equal",
      });
      broadcastTourEvent(tourId, "spending_added");
      return apiSuccess({ spending: created }, 201);
    }

    if (body.action === "add_itinerary") {
      const created = await createTourItineraryItem({
        tourId,
        userId: ctx.user.id,
        day: body.day,
        groupTitle: body.groupTitle,
        time: body.time,
        timeEnd: body.timeEnd ?? null,
        title: body.title,
        location: body.location,
        type: body.type,
        costDisplay: body.costDisplay,
        notes: body.notes,
      });
      broadcastTourEvent(tourId, "itinerary_added");
      return apiSuccess({ item: created }, 201);
    }

    if (body.action === "add_checklist") {
      const created = await createTourChecklistItem({
        tourId,
        userId: ctx.user.id,
        name: body.name,
        category: body.category,
        assignedTo: body.assignedTo,
      });
      broadcastTourEvent(tourId, "checklist_added");
      return apiSuccess({ item: created }, 201);
    }

    if (body.action === "update_itinerary") {
      const updated = await updateTourItineraryItem(body.itemId, tourId, ctx.user.id, {
        ...(body.groupTitle !== undefined ? { groupTitle: body.groupTitle } : {}),
        ...(body.time !== undefined ? { time: body.time } : {}),
        ...(body.timeEnd !== undefined ? { timeEnd: body.timeEnd } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.costDisplay !== undefined ? { costDisplay: body.costDisplay } : {}),
      });
      broadcastTourEvent(tourId, "itinerary_updated");
      return apiSuccess({ item: updated });
    }

    const updated = await toggleTourChecklistItem(
      body.itemId,
      ctx.user.id,
      body.completed ? 1 : 0
    );
    broadcastTourEvent(tourId, "checklist_toggled");
    return apiSuccess({ item: updated });
  } catch (err) {
    return handleRouteError(err);
  }
}
