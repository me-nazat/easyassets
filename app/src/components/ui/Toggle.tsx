"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: ToggleProps) {
  const autoId = useId();
  const toggleId = id ?? autoId;

  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && (
        <label htmlFor={toggleId} className="cursor-pointer space-y-0.5">
          {label ? (
            <span className="block text-sm font-medium text-[var(--ea-ink)]">{label}</span>
          ) : null}
          {description ? (
            <span className="block text-xs text-[var(--ea-ink-muted)]">{description}</span>
          ) : null}
        </label>
      )}
      <button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          "disabled:opacity-45 disabled:cursor-not-allowed",
          checked
            ? "bg-primary border-primary"
            : "bg-[var(--ea-surface-2)] border-[var(--ea-border-strong)]"
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
            checked ? "translate-x-6" : "translate-x-1"
          )}
        />
      </button>
    </div>
  );
}
