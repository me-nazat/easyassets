"use client";

import { useState } from "react";
import en from "@/locales/en.json";
import { Slider } from "@/components/ui/Slider";

export interface SliderBlockProps {
  label?: string;
  defaultValue?: number;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  className?: string;
  onChange?: (next: number) => void;
}

export function SliderBlock({
  label = en.blocks.sliderLabel,
  defaultValue = 25000,
  value,
  min = 0,
  max = 100000,
  step = 1000,
  prefix = "৳",
  suffix = "",
  disabled = false,
  className,
  onChange,
}: SliderBlockProps) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;

  return (
    <Slider
      label={label}
      value={current}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={className}
      formatValue={(v) => `${prefix}${v.toLocaleString()}${suffix}`}
      onChange={(next) => {
        setInternal(next);
        onChange?.(next);
      }}
    />
  );
}
