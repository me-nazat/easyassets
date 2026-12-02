"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { MotionRouteReveal, SolidSurface } from "@/components/motion";
import { toast } from "@/components/ui/Toast";

export default function NewTourPage() {
  const router = useRouter();
  const { currency } = useApp();
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [tourCurrency, setTourCurrency] = useState(currency);
  const [budget, setBudget] = useState("50000");
  const [participantsRaw, setParticipantsRaw] = useState("You, Nadia, Karim");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const participants = participantsRaw
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const res = await apiFetch<{ tour: { id: number } }>("/api/tours", {
        method: "POST",
        body: JSON.stringify({
          name,
          destination,
          currency: tourCurrency,
          budget: Number(budget) || 0,
          participants: participants.length ? participants : ["Organizer"],
        }),
      });
      toast.success("Trip workspace created");
      router.push(`/tours/${res.tour.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create trip");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageIntro className="max-w-xl mx-auto space-y-8">
      <PageSection stage="header">
        <PageHeader
          eyebrow="Group Travel"
          title="Create Group Trip"
          subtitle="Set up shared expenses, itinerary segments, and a packing checklist."
        />
      </PageSection>
      <MotionRouteReveal principle="slow-in-slow-out">
        <SolidSurface>
          <Card>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Trip Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Sylhet Tea Valley Escape" />
              <Input label="Destination" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Sylhet, Bangladesh" />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Currency"
                  value={tourCurrency}
                  onChange={(e) => setTourCurrency(e.target.value)}
                  options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
                />
                <Input label="Group Budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} />
              </div>
              <Input
                label="Participants (comma-separated)"
                required
                value={participantsRaw}
                onChange={(e) => setParticipantsRaw(e.target.value)}
              />
              <Button type="submit" loading={saving} className="w-full">
                Launch Trip Workspace
              </Button>
            </form>
          </Card>
        </SolidSurface>
      </MotionRouteReveal>
    </PageIntro>
  );
}
