"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/Toggle";

export interface SwitchBlockProps {
  label?: string;
  description?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}

export function SwitchBlock({
  label = "Privacy amount mask",
  description = "Hide sensitive ৳ balances in shared rooms and screenshots.",
  defaultChecked = true,
  checked,
  disabled = false,
  onChange,
}: SwitchBlockProps) {
  const [internal, setInternal] = useState(defaultChecked);
  const current = checked ?? internal;

  return (
    <Toggle
      label={label}
      description={description}
      checked={current}
      disabled={disabled}
      onChange={(next) => {
        setInternal(next);
        onChange?.(next);
      }}
    />
  );
}
