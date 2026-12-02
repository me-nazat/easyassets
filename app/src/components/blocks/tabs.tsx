"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Tabs, type TabItem } from "@/components/ui/Tabs";

export interface TabsBlockItem {
  id: string;
  label: string;
  badge?: string | number;
  summary?: string;
}

export interface TabsBlockProps {
  items: ReadonlyArray<TabsBlockItem>;
  defaultValue?: string;
  value?: string;
  layoutId?: string;
  showPanel?: boolean;
  className?: string;
  onChange?: (id: string) => void;
  renderPanel?: (activeId: string) => ReactNode;
}

const DEFAULT_TABS: TabsBlockItem[] = [
  { id: "month", label: "This Month", badge: "18", summary: "Income ৳1,48,000 against ৳64,200 outflows across 18 settled entries." },
  { id: "quarter", label: "90 Days", badge: "54", summary: "Net savings rate averaged 42.4% with zero missed utility caps." },
  { id: "year", label: "FY 2026", summary: "Annualised liquid reserve grew by ৳3,80,000 year to date." },
];

export function TabsBlock({
  items = DEFAULT_TABS,
  defaultValue,
  value,
  layoutId = "block-tabs",
  showPanel = true,
  className,
  onChange,
  renderPanel,
}: TabsBlockProps) {
  const firstId = items[0]?.id ?? "month";
  const [internal, setInternal] = useState(defaultValue ?? firstId);
  const activeId = value ?? internal;
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  const handleSelect = (nextId: string) => {
    setInternal(nextId);
    onChange?.(nextId);
  };

  const tabItems: TabItem<string>[] = items.map((item) => ({
    id: item.id,
    label: item.label,
    badge: item.badge,
  }));

  return (
    <div className={cn("space-y-3", className)}>
      <Tabs items={tabItems} value={activeId} onChange={handleSelect} layoutId={layoutId} />
      {showPanel && (renderPanel || activeItem?.summary) ? (
        <div
          role="tabpanel"
          className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3.5 text-sm text-[var(--ea-ink-secondary)]"
        >
          {renderPanel ? renderPanel(activeId) : activeItem?.summary}
        </div>
      ) : null}
    </div>
  );
}
