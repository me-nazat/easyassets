"use client";

import { useId, useState } from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

export interface InputGroupBlockProps {
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  value?: string;
  prefix?: string;
  suffix?: string;
  actionLabel?: string;
  showSearchIcon?: boolean;
  type?: "text" | "search" | "number";
  className?: string;
  onChange?: (next: string) => void;
  onAction?: (currentValue: string) => void;
}

export function InputGroupBlock({
  label = en.blocks.inputSearchLabel,
  placeholder = en.blocks.inputSearchPlaceholder,
  defaultValue = "",
  value,
  prefix = "৳",
  suffix = "BDT",
  actionLabel = "Apply",
  showSearchIcon = false,
  type = "text",
  className,
  onChange,
  onAction,
}: InputGroupBlockProps) {
  const inputId = useId();
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;

  const handleChange = (next: string) => {
    setInternal(next);
    onChange?.(next);
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-[length:var(--text-small)] font-semibold text-[var(--ea-ink-secondary)]"
        >
          {label}
        </label>
      ) : null}
      <div className="flex h-11 items-stretch overflow-hidden rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] focus-within:border-[var(--ea-border-interactive)] focus-within:ring-2 focus-within:ring-primary/20">
        {prefix ? (
          <span className="inline-flex items-center border-r border-[var(--ea-divider)] bg-[var(--ea-surface)] px-3 font-mono text-xs font-semibold text-[var(--ea-ink-secondary)] select-none">
            {prefix}
          </span>
        ) : showSearchIcon ? (
          <span className="inline-flex items-center pl-3 text-[var(--ea-ink-muted)]" aria-hidden="true">
            <MagnifyingGlassIcon className="h-4 w-4" />
          </span>
        ) : null}
        <input
          id={inputId}
          type={type}
          value={current}
          placeholder={placeholder}
          onChange={(e) => handleChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)] focus:outline-none"
        />
        {suffix ? (
          <span className="inline-flex items-center px-2.5 text-[length:var(--text-caption)] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)] select-none">
            {suffix}
          </span>
        ) : null}
        {actionLabel ? (
          <button
            type="button"
            onClick={() => onAction?.(current)}
            className="ea-focus-outline border-l border-[var(--ea-divider)] bg-[var(--ea-surface)] px-3.5 text-xs font-semibold text-[var(--ea-ink)] transition-colors hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-primary-text)] cursor-pointer"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
