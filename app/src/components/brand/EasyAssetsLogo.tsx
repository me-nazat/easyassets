"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

interface EasyAssetsLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * EasyAssets geometric portfolio-prism mark: three ascending asset strata
 * enclosed in a precision chamfered frame.
 */
export function EasyAssetsLogo({
  size = 34,
  showWordmark = true,
  className,
  wordmarkClassName,
}: EasyAssetsLogoProps) {
  const gradId = useId();
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="58" x2="58" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-gradient-start)" />
            <stop offset="55%" stopColor="var(--color-gradient-mid)" />
            <stop offset="100%" stopColor="var(--color-gradient-end)" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gradId})`} />
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="15"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        {/* Stylised ascending asset strata + diamond anchor */}
        <path
          d="M17 41.5L27.5 31L35.5 37L47 21.5"
          stroke="var(--color-text-main)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39.5 21.5H47V29"
          stroke="var(--color-text-main)"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="16" y="45.5" width="9" height="4.5" rx="2.25" fill="rgba(250,250,250,0.68)" />
        <rect x="27.5" y="42.5" width="9" height="7.5" rx="2.25" fill="rgba(250,250,250,0.84)" />
        <rect x="39" y="38.5" width="9" height="11.5" rx="2.25" fill="var(--color-text-main)" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-heading text-lg font-bold tracking-tight text-[var(--ea-ink)]",
            wordmarkClassName
          )}
        >
          Easy<span className="text-primary">Assets</span>
        </span>
      )}
    </span>
  );
}
