"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { apiFetch } from "@/lib/client-api";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";
import { AnticipationButton, MotionRouteReveal } from "@/components/motion";

export default function JoinTourPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [participantId, setParticipantId] = useState("");
  const { data, isLoading, error, mutate } = useSWR<{
    tour: { id: number; name: string; destination: string };
    participants: Array<{ id: number; name: string }>;
  }>(`/api/tours/join?code=${encodeURIComponent(code)}`);

  async function handleJoin() {
    if (!data) return;
    await apiFetch("/api/tours/join", {
      method: "POST",
      body: JSON.stringify({
        code,
        participantId: Number(participantId || data.participants[0]?.id),
      }),
    });
    toast.success(`Joined ${data.tour.name}`);
    router.push(`/tours/${data.tour.id}`);
  }

  return (
    <PageIntro className="max-w-md mx-auto py-8 space-y-6">
      <PageSection stage="header">
        <PageHeader
          eyebrow="Trip Invite"
          title={data ? `Join ${data.tour.name}` : "Trip Invitation"}
          subtitle="Confirm your participant seat to sync shared expenses and checklists."
        />
      </PageSection>
      {error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not resolve trip invitation"}
          onRetry={() => void mutate()}
        />
      ) : (
        <MotionRouteReveal principle="slow-in-slow-out">
          <Card className="space-y-4">
            <CardHeader
              title={data ? data.tour.name : "Loading trip invite..."}
              subtitle={data?.tour.destination || "Link your account to sync expenses and checklists"}
            />
            {isLoading && !data ? (
              <Skeleton className="h-24 w-full" />
            ) : data ? (
              <>
                <Select
                  label="Select your name"
                  value={participantId || String(data.participants[0]?.id ?? "")}
                  onChange={(e) => setParticipantId(e.target.value)}
                  options={data.participants.map((p) => ({ value: String(p.id), label: p.name }))}
                />
                <AnticipationButton
                  onAction={() => void handleJoin()}
                  className="inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-control)] bg-primary px-4 text-sm font-semibold text-white hover:opacity-95"
                >
                  Link Account &amp; Open Trip
                </AnticipationButton>
              </>
            ) : null}
          </Card>
        </MotionRouteReveal>
      )}
    </PageIntro>
  );
}
