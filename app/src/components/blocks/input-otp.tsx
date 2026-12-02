"use client";

import { useState } from "react";
import en from "@/locales/en.json";
import { InputOtp } from "@/components/ui/InputOtp";

export interface InputOtpBlockProps {
  label?: string;
  length?: number;
  defaultValue?: string;
  value?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  onChange?: (next: string) => void;
}

export function InputOtpBlock({
  label = en.blocks.otpLabel,
  length = 6,
  defaultValue = "482910",
  value,
  error,
  disabled = false,
  className,
  onChange,
}: InputOtpBlockProps) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;

  return (
    <InputOtp
      label={label}
      length={length}
      value={current}
      error={error}
      disabled={disabled}
      className={className}
      onChange={(next) => {
        setInternal(next);
        onChange?.(next);
      }}
    />
  );
}
