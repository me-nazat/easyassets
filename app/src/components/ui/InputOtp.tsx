"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { errorShakeVariants, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface InputOtpProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function InputOtp({
  length = 6,
  value,
  onChange,
  error,
  disabled = false,
  label,
  className,
}: InputOtpProps) {
  const { enabled } = useMotionSafe();
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [isShaking, setIsShaking] = useState(false);
  const prevErrorRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (error && error !== prevErrorRef.current) {
      setIsShaking(true);
      const t = window.setTimeout(() => setIsShaking(false), 460);
      prevErrorRef.current = error;
      return () => window.clearTimeout(t);
    }
    if (!error) prevErrorRef.current = undefined;
  }, [error]);

  const chars = Array.from({ length }, (_, i) => value[i] ?? "");

  function setAt(index: number, char: string) {
    const next = chars.slice();
    next[index] = char;
    onChange(next.join("").slice(0, length));
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <span className="block text-[length:var(--text-small)] font-semibold text-[var(--ea-ink-secondary)]">
          {label}
        </span>
      ) : null}
      <motion.div
        variants={errorShakeVariants}
        animate={enabled && isShaking ? "shake" : "idle"}
        className="flex items-center gap-2"
        role="group"
        aria-label={label ?? "One-time passcode"}
      >
        {chars.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            disabled={disabled}
            value={digit}
            aria-label={`Digit ${idx + 1}`}
            onChange={(e) => {
              const clean = e.target.value.replace(/\D/g, "").slice(-1);
              setAt(idx, clean);
              if (clean && idx < length - 1) {
                inputRefs.current[idx + 1]?.focus();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !chars[idx] && idx > 0) {
                inputRefs.current[idx - 1]?.focus();
              } else if (e.key === "ArrowLeft" && idx > 0) {
                inputRefs.current[idx - 1]?.focus();
              } else if (e.key === "ArrowRight" && idx < length - 1) {
                inputRefs.current[idx + 1]?.focus();
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
              if (!pasted) return;
              onChange(pasted);
              const focusIdx = Math.min(length - 1, pasted.length - 1);
              inputRefs.current[focusIdx]?.focus();
            }}
            className={cn(
              "ea-focus-outline h-11 w-10 rounded-[var(--radius-control)] border bg-[var(--ea-surface)] text-center font-heading text-base font-bold tabular-nums text-[var(--ea-ink)] transition-colors duration-[var(--duration-hover)]",
              error ? "border-accent-rose" : "border-[var(--ea-border)] focus:border-primary",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          />
        ))}
      </motion.div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--ea-rose-text)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
