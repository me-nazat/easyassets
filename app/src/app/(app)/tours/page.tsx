"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { MOTION } from "@/lib/motion";
import { MotionRouteReveal, SolidSurface } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";

interface TourSummary {
  id: number;
  name: string;
  destination: string;
  currency: string;
  inviteCode: string;
  budget: number;
}

export default function ToursListPage() {
  const router = useRouter();
  const { user } = useApp();
  const { data, isLoading, error, mutate } = useSWR<{ tours: TourSummary[] }>(user ? "/api/tours" : null);
  const tours = data?.tours ?? [];

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Group Travel"
          title="Trip Budget Manager"
          subtitle="Coordinate itineraries, shared trip costs, checklists, and settlements."
          actions={
            <Link href="/tours/new">
              <Button size="sm" leftIcon={<MaterialIcon name="add" size={20} />}>
                New Trip
              </Button>
            </Link>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create and collaborate on group trips">
          <></>
        </GuestGuard>
      ) : null}

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={tours.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "trips",
          icon: <MaterialIcon name="luggage" size={24} />,
          title: "No group trips yet",
          description: "Launch a shared trip workspace with live itinerary, checklist, and settlement solver.",
          actionLabel: "Create First Trip",
          onAction: () => router.push("/tours/new"),
        }}
      >
        <MotionRouteReveal principle="staggering">
          <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards}>
            {tours.map((t, idx) => (
              <MotionListItem
                key={t.id}
                index={idx}
                stagger={MOTION.stagger.cards}
                className={
                  idx === 0 && tours.length > 1
                    ? "md:col-span-7"
                    : idx === 1
                      ? "md:col-span-5"
                      : "md:col-span-6"
                }
              >
                <Link href={`/tours/${t.id}`} className="block h-full">
                  <SolidSurface className="h-full">
                    <Card variant="interactive" className="space-y-4 h-full">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{t.name}</h3>
                          <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                            {t.destination || "Group Expedition"}
                          </p>
                        </div>
                        <Badge tone="primary">{t.currency}</Badge>
                      </div>
                      <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]">
                        Budget: <Money value={t.budget} currency={t.currency} />
                      </p>
                      <p className="text-xs text-[var(--ea-ink-secondary)]">
                        Invite code: <span className="font-mono font-semibold text-[var(--ea-ink)]">{t.inviteCode}</span>
                      </p>
                    </Card>
                  </SolidSurface>
                </Link>
              </MotionListItem>
            ))}
          </MotionList>
        </MotionRouteReveal>
      </SurfaceState>
    </PageIntro>
  );
}
