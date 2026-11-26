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
 * EasyAssets geometric "EA" monogram: precision rounded square with
 * electric-blue-to-emerald gradient stroke + optically kerned wordmark.
 */
export function EasyAssetsLogo({
  size = 34,
  showWordmark = true,
  className,
  wordmarkClassName,
}: EasyAssetsLogoProps) {
  const uid = useId();
  const strokeGradId = `${uid}-stroke`;
  const fillGradId = `${uid}-fill`;
  const accentGradId = `${uid}-accent`;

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
          <linearGradient id={fillGradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-surface-dark-2)" />
            <stop offset="100%" stopColor="var(--color-bg-dark)" />
          </linearGradient>
          <linearGradient id={strokeGradId} x1="6" y1="58" x2="58" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-primary)" />
            <stop offset="55%" stopColor="var(--ea-chart-2)" />
            <stop offset="100%" stopColor="var(--color-accent-emerald)" />
          </linearGradient>
          <linearGradient id={accentGradId} x1="33" y1="35" x2="46" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-primary)" />
            <stop offset="100%" stopColor="var(--color-accent-emerald)" />
          </linearGradient>
        </defs>

        {/* Rounded square frame with gradient hairline stroke */}
        <rect x="4" y="4" width="56" height="56" rx="15" fill={`url(#${fillGradId})`} />
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="14"
          stroke={`url(#${strokeGradId})`}
          strokeWidth="2.2"
        />
        <rect
          x="8.5"
          y="8.5"
          width="47"
          height="47"
          rx="11"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1"
        />

        {/* Geometric "E" */}
        <path
          d="M28.5 22H17.5V42H28.5"
          stroke="var(--color-text-main)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 32H26.5"
          stroke="var(--color-text-main)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Geometric "A" */}
        <path
          d="M32.5 42L40 22L47.5 42"
          stroke="var(--color-text-main)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M35.5 35.5H44.5"
          stroke={`url(#${accentGradId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            "font-heading text-[1.125rem] font-semibold tracking-[-0.035em] text-[var(--ea-ink)] leading-none",
            wordmarkClassName
          )}
        >
          Easy
          <span className="font-bold tracking-[-0.03em] text-[var(--ea-primary-text)] ml-[0.5px]">
            Assets
          </span>
        </span>
      )}
    </span>
  );
}
