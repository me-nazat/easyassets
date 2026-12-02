"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { MOTION } from "@/lib/motion";
import { FollowThrough, MotionRouteReveal } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ rules: RuleRow[] }>(
    user ? "/api/automation-rules" : null
  );
  const rules = data?.rules ?? [];

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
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
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(rule: RuleRow) {
    const prev = data?.rules ?? [];
    await mutate(
      { rules: prev.map((r) => (r.id === rule.id ? { ...r, active: !r.active } : r)) },
      false
    );
    try {
      await apiFetch("/api/automation-rules", {
        method: "PATCH",
        body: JSON.stringify({ id: rule.id, active: !rule.active }),
      });
      mutate();
    } catch {
      await mutate({ rules: prev }, false);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    const prev = data?.rules ?? [];
    await mutate({ rules: prev.filter((r) => r.id !== id) }, false);
    try {
      await apiFetch(`/api/automation-rules?id=${id}`, { method: "DELETE" });
      mutate();
    } catch {
      await mutate({ rules: prev }, false);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Automation & Vault"
          title="Automation Rules Engine"
          subtitle="Automate transaction categorization and tax tagging on import."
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

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={rules.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "rules",
          icon: <MaterialIcon name="tune" size={20} />,
          title: "No automation rules active",
          description: 'Match merchants like "Shwapno" or "Pathao" to auto-assign categories.',
          actionLabel: "Create First Rule",
          onAction: () => setOpen(true),
        }}
      >
        <MotionRouteReveal principle="staggering">
          <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
            {rules.map((r, idx) => {
              const span = idx === 0 && rules.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
              return (
                <MotionListItem key={r.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                  <Card tier={idx === 0 ? "hero" : "standard"} className="space-y-4 h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{r.name}</h3>
                      <FollowThrough delayMs={70}>
                        <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                          If description contains &ldquo;{r.triggerValue}&rdquo; → {r.actionValue}
                        </p>
                      </FollowThrough>
                    </div>
                    <IconButton
                      label="Delete rule"
                      loading={deletingId === r.id}
                      onClick={() => void handleDelete(r.id)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </IconButton>
                  </div>
                  <Toggle checked={r.active} onChange={() => handleToggle(r)} label="Rule active" />
                  </Card>
                </MotionListItem>
              );
            })}
          </MotionList>
        </MotionRouteReveal>
      </SurfaceState>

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
            <Button type="submit" loading={creating}>Save Rule</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
