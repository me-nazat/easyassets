"use client";

import Link from "next/link";
import useSWR from "swr";
import { GlobeAltIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

interface TourSummary {
  id: number;
  name: string;
  destination: string;
  currency: string;
  inviteCode: string;
  budget: number;
}

export default function ToursListPage() {
  const { user } = useApp();
  const { data } = useSWR<{ tours: TourSummary[] }>(user ? "/api/tours" : null);
  const tours = data?.tours ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Trip Budget Manager
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Plan group itineraries, shared expenses, packing checklists, and instant settlements.
          </p>
        </div>
        <Link href="/tours/new">
          <Button size="sm" leftIcon={<PlusIcon className="h-4 w-4" />}>
            New Trip
          </Button>
        </Link>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create and collaborate on group trips">
          <></>
        </GuestGuard>
      ) : null}

      {tours.length === 0 ? (
        <EmptyState
          icon={<GlobeAltIcon className="h-6 w-6" />}
          title="No group trips yet"
          description="Launch a shared trip workspace with live itinerary, checklist, and settlement solver."
          actionLabel="Create First Trip"
          onAction={() => (window.location.href = "/tours/new")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tours.map((t) => (
            <Link key={t.id} href={`/tours/${t.id}`}>
              <Card interactive className="space-y-3 h-full">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-[var(--ea-ink)]">{t.name}</h3>
                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      {t.destination || "Group Expedition"}
                    </p>
                  </div>
                  <Badge tone="primary">{t.currency}</Badge>
                </div>
                <p className="font-heading text-xl font-bold tabular-nums">
                  Budget: {formatCurrency(t.budget, t.currency)}
                </p>
                <p className="text-xs text-[var(--ea-ink-secondary)]">
                  Invite code: <span className="font-mono font-semibold">{t.inviteCode}</span>
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
