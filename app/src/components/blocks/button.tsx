"use client";

import type { ReactNode } from "react";
import en from "@/locales/en.json";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";

export interface ButtonBlockProps {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  sheen?: boolean;
  fullWidth?: boolean;
  className?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  onClick?: () => void;
}

export function ButtonBlock({
  label = en.blocks.buttonLabel,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  sheen = false,
  fullWidth = false,
  className,
  leftIcon,
  rightIcon,
  onClick,
}: ButtonBlockProps) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      sheen={sheen}
      leftIcon={leftIcon}
      rightIcon={rightIcon}
      onClick={onClick}
      className={fullWidth ? `w-full ${className ?? ""}`.trim() : className}
    >
      {label}
    </Button>
  );
}
