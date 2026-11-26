"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { AdjustmentsHorizontalIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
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

  const { data, mutate } = useSWR<{ rules: RuleRow[] }>(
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Automation Rules Engine
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Automatically categorize transactions and flag tax deductions on ingestion.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
          New Rule
        </Button>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to configure transaction automation rules">
          <></>
        </GuestGuard>
      ) : null}

      {rules.length === 0 ? (
        <EmptyState
          icon={<AdjustmentsHorizontalIcon className="h-6 w-6" />}
          title="No automation rules active"
          description='Match merchants like "Shwapno" or "Pathao" to auto-assign categories.'
          actionLabel="Create First Rule"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((r) => (
            <Card key={r.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-base font-bold text-[var(--ea-ink)]">{r.name}</h3>
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                    If description contains &ldquo;{r.triggerValue}&rdquo; → {r.actionValue}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  aria-label="Delete rule"
                  className="text-accent-rose cursor-pointer"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
              <Toggle checked={r.active} onChange={() => handleToggle(r)} label="Rule active" />
            </Card>
          ))}
        </div>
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
    </div>
  );
}
