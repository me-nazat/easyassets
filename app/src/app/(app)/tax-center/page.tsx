"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { downloadExport } from "@/lib/export-client";
import { MOTION } from "@/lib/motion";
import { FollowThrough, MotionRouteReveal } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface TaxItem {
  id: number;
  taxYear: number;
  deductionCategory: string;
  amount: number;
  currency: string;
  status: "pending" | "verified" | "dismissed";
}

export default function TaxCenterPage() {
  const { user, currency } = useApp();
  const [open, setOpen] = useState(false);
  const [deductionCategory, setDeductionCategory] = useState("DPS / Savings Rebate");
  const [amount, setAmount] = useState("");
  const [savingTax, setSavingTax] = useState(false);
  const [exportingSchedule, setExportingSchedule] = useState(false);

  const { data, isLoading, error, mutate } = useSWR<{ deductions: TaxItem[] }>(
    user ? "/api/tax" : null
  );
  const deductions = data?.deductions ?? [];
  const totalVerified = deductions
    .filter((d) => d.status === "verified")
    .reduce((s, d) => s + d.amount, 0);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (savingTax) return;
    setSavingTax(true);
    try {
      await apiFetch("/api/tax", {
        method: "POST",
        body: JSON.stringify({
          taxYear: new Date().getFullYear(),
          deductionCategory,
          amount: Number(amount),
          currency,
        }),
      });
      toast.success("Tax deduction logged");
      setAmount("");
      setOpen(false);
      mutate();
    } finally {
      setSavingTax(false);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Compliance"
          title="Tax Center & Rebate Queue"
          subtitle="Log deductible investments and rebates for instant schedule exports."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={exportingSchedule}
                onClick={async () => {
                  setExportingSchedule(true);
                  try {
                    await downloadExport({ format: "pdf", currency, fallbackName: "easyassets-tax-schedule.pdf" });
                  } finally {
                    setExportingSchedule(false);
                  }
                }}
                leftIcon={<MaterialIcon name="download" size={20} />}
              >
                Download Schedule
              </Button>
              <Button size="sm" onClick={() => setOpen(true)} leftIcon={<MaterialIcon name="add" size={20} />}>
                Log Deduction
              </Button>
            </div>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track tax deductions and rebates">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <StatCard
            featured
            deltaTone="emerald"
            sparklineTone="emerald"
            icon={<MaterialIcon name="verified" size={20} />}
            label="Verified Deductible Total"
            value={totalVerified}
            currency={currency}
            hint={`${deductions.length} logged item${deductions.length === 1 ? "" : "s"}`}
          />
        </div>

        <MotionRouteReveal principle="staggering" className="lg:col-span-7">
          <FollowThrough delayMs={75}>
            <SurfaceState
            loading={isLoading && !data}
            error={error}
            isEmpty={deductions.length === 0}
            onRetry={() => void mutate()}
            skeleton={<Skeleton className="h-44 w-full rounded-[var(--ea-radius-lg)]" />}
            emptyProps={{
              illustration: "tax",
              icon: <MaterialIcon name="percent" size={24} />,
              title: "No tax deductions logged",
              description: "Record eligible rebates, DPS contributions, or business expenses.",
              actionLabel: "Add Deduction",
              onAction: () => setOpen(true),
            }}
          >
            <Card className="divide-y divide-[var(--ea-border)]">
              <CardHeader
                eyebrow="Rebates"
                title="Deductions Ledger"
                subtitle={`${deductions.length} recorded entries`}
                className="pb-3"
              />
              {deductions.map((d, idx) => (
                <MotionListItem key={d.id} index={idx} stagger={MOTION.stagger.divergingBar}>
                  <div className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-semibold text-[var(--ea-ink)]">{d.deductionCategory}</p>
                      <p className="text-xs text-[var(--ea-ink-muted)]">Tax Year {d.taxYear}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge dot tone={d.status === "verified" ? "emerald" : "amber"}>
                        {d.status}
                      </Badge>
                      <span className="font-bold tabular-nums text-[var(--ea-ink)]">
                        <Money value={d.amount} currency={d.currency} />
                      </span>
                    </div>
                  </div>
                </MotionListItem>
              ))}
            </Card>
          </SurfaceState>
          </FollowThrough>
        </MotionRouteReveal>
      </PageSection>

      <Modal open={open} onClose={() => setOpen(false)} title="Log Tax Deduction">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Category" required value={deductionCategory} onChange={(e) => setDeductionCategory(e.target.value)} />
          <Input label="Amount" type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={savingTax}>Save</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
