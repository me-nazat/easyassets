import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type IconSize = 20 | 24;

export interface MaterialIconProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  size?: IconSize;
  decorative?: boolean;
}

/**
 * Single-family Material Symbols Rounded icon wrapper.
 * Locked to 20px or 24px with uniform wght 400 stroke across the entire product.
 */
export function MaterialIcon({
  name,
  size = 20,
  decorative = true,
  className,
  ...rest
}: MaterialIconProps) {
  return (
    <span
      aria-hidden={decorative ? "true" : undefined}
      style={{ fontSize: `${size}px`, width: `${size}px`, height: `${size}px` }}
      className={cn(
        "material-symbols-rounded inline-flex shrink-0 items-center justify-center leading-none",
        className
      )}
      {...rest}
    >
      {name}
    </span>
  );
}
