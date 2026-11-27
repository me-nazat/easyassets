"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

interface RuleRow {
  id: number;
  name: string;
  triggerType: "description_contains" | "amount_above";
  triggerValue: string;
  actionType: "set_category" | "flag_tax";
  actionValue: string;
  active: boolean;
}

export default function AutomationRulesPage() {
  const { user } = useApp();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [triggerValue, setTriggerValue] = useState("");
  const [actionValue, setActionValue] = useState("Food");

  const { data, isLoading, error, mutate } = useSWR<{ rules: RuleRow[] }>(
    user ? "/api/automation-rules" : null
  );
  const rules = data?.rules ?? [];

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/automation-rules", {
      method: "POST",
      body: JSON.stringify({
        name,
        triggerType: "description_contains",
        triggerValue,
        actionType: "set_category",
        actionValue,
      }),
    });
    toast.success("Automation rule created");
    setName("");
    setTriggerValue("");
    setOpen(false);
    mutate();
  }

  async function handleToggle(rule: RuleRow) {
    await apiFetch("/api/automation-rules", {
      method: "PATCH",
      body: JSON.stringify({ id: rule.id, active: !rule.active }),
    });
    mutate();
  }

  async function handleDelete(id: number) {
    await apiFetch(`/api/automation-rules?id=${id}`, { method: "DELETE" });
    mutate();
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Automation & Vault"
          title="Automation Rules Engine"
          subtitle="Automatically categorize transactions and flag tax deductions on ingestion."
          actions={
            <Button
              size="sm"
              sheen
              onClick={() => setOpen(true)}
              leftIcon={<MaterialIcon name="add" size={20} />}
            >
              New Rule
            </Button>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to configure transaction automation rules">
          <></>
        </GuestGuard>
      ) : null}

      {isLoading && !data ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
          <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
        </div>
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not load automation rules"}
          onRetry={() => void mutate()}
        />
      ) : rules.length === 0 ? (
        <EmptyState
          illustration="rules"
          icon={<MaterialIcon name="tune" size={20} />}
          title="No automation rules active"
          description='Match merchants like "Shwapno" or "Pathao" to auto-assign categories.'
          actionLabel="Create First Rule"
          onAction={() => setOpen(true)}
        />
      ) : (
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-2" stagger={0.045} layout="position">
          {rules.map((r, idx) => (
            <MotionListItem key={r.id} index={idx} stagger={0.045} layout="position">
              <Card className="space-y-4 h-full">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{r.name}</h3>
                    <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                      If description contains &ldquo;{r.triggerValue}&rdquo; → {r.actionValue}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    aria-label="Delete rule"
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                  >
                    <MaterialIcon name="delete" size={20} />
                  </button>
                </div>
                <Toggle checked={r.active} onChange={() => handleToggle(r)} label="Rule active" />
              </Card>
            </MotionListItem>
          ))}
        </MotionList>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Categorization Rule">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Rule Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Auto-tag Pathao Rides" />
          <Input label="Description Contains" required value={triggerValue} onChange={(e) => setTriggerValue(e.target.value)} placeholder="pathao" />
          <Select
            label="Assign Category"
            value={actionValue}
            onChange={(e) => setActionValue(e.target.value)}
            options={["Food", "Transport", "Housing", "Utilities", "Shopping", "Health", "Business", "Other"].map(
              (c) => ({ value: c, label: c })
            )}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Rule</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
