"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface EasyAssetsLogoProps {
  size?: number;
  showWordmark?: boolean;
  animated?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * EasyAssets geometric faceted vault-crest mark:
 * An octagonal vault prism enclosing two ascending portfolio facets converging
 * on an emerald summit node, paired with an optically balanced wordmark lockup.
 */
export function EasyAssetsLogo({
  size = 34,
  showWordmark = true,
  animated = false,
  className,
  wordmarkClassName,
}: EasyAssetsLogoProps) {
  const uid = useId();
  const frameGradId = `${uid}-frame`;
  const facetGradId = `${uid}-facet`;
  const crestGradId = `${uid}-crest`;
  const { enabled } = useMotionSafe();
  const runHeroMotion = animated && enabled;

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none align-middle", className)}>
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
        initial={runHeroMotion ? { scale: 0.92, rotate: -4 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={runHeroMotion ? SPRINGS.smooth : INSTANT_TRANSITION}
      >
        <defs>
          <linearGradient id={frameGradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-surface-dark-2)" />
            <stop offset="100%" stopColor="var(--color-bg-dark)" />
          </linearGradient>
          <linearGradient id={crestGradId} x1="8" y1="56" x2="56" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-primary)" />
            <stop offset="52%" stopColor="var(--ea-gold)" />
            <stop offset="100%" stopColor="var(--color-accent-emerald)" />
          </linearGradient>
          <linearGradient id={facetGradId} x1="20" y1="44" x2="46" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--ea-gold-bright)" />
            <stop offset="58%" stopColor="var(--ea-gold)" />
            <stop offset="100%" stopColor="var(--color-accent-emerald)" />
          </linearGradient>
        </defs>

        {/* Chamfered octagonal vault silhouette */}
        <path
          d="M20 6H44L58 20V44L44 58H20L6 44V20L20 6Z"
          fill={`url(#${frameGradId})`}
          stroke={`url(#${crestGradId})`}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Subtle recessed champagne-gold vault hairline ring */}
        <path
          d="M21.5 10.5H42.5L53.5 21.5V42.5L42.5 53.5H21.5L10.5 42.5V21.5L21.5 10.5Z"
          stroke="rgba(232, 193, 102, 0.22)"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Lower base facet (capital floor) */}
        <motion.path
          d="M19 42L27 33L34 38L45 23"
          stroke="var(--color-text-main)"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={runHeroMotion ? { pathLength: 0.2, opacity: 0.5 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={runHeroMotion ? { duration: 0.28, ease: MOTION.easings.smoothOut } : INSTANT_TRANSITION}
        />

        {/* Ascending portfolio ledger prism + emerald summit node */}
        <motion.path
          d="M19 25H31L26 31"
          stroke={`url(#${facetGradId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={
            runHeroMotion
              ? { opacity: [0.85, 1, 0.85] }
              : undefined
          }
          transition={
            runHeroMotion
              ? { duration: 0.28, repeat: 1, ease: "easeInOut" }
              : undefined
          }
        />
        <circle cx="45" cy="22.5" r="3.4" fill="var(--ea-gold-bright)" />
        <circle cx="45" cy="22.5" r="1.6" fill="var(--color-accent-emerald)" />
      </motion.svg>

      {showWordmark && (
        <span
          className={cn(
            "inline-flex items-baseline font-heading text-[1.125rem] font-medium tracking-[-0.03em] text-[var(--ea-ink)] leading-none",
            wordmarkClassName
          )}
        >
          <span>Easy</span>
          <span className="font-semibold tracking-[-0.02em] text-[var(--ea-primary-text)] ml-[1px]">
            Assets
          </span>
        </span>
      )}
    </span>
  );
}
