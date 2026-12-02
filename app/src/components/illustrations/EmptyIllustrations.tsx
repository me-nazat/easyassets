"use client";

import { motion } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";
import { Illustration, type IllustrationProps } from "./Illustration";

export const EMPTY_ILLUSTRATION_KEYS = [
  "transactions",
  "budgets",
  "goals",
  "accounts",
  "networth",
  "documents",
  "debts",
  "investments",
  "subscriptions",
  "rules",
  "household",
  "trips",
  "tax",
  "benchmarks",
  "achievements",
  "chat",
  "search",
  "notifications",
  "bankImport",
  "fire",
] as const;

export type EmptyIllustrationKind =
  | (typeof EMPTY_ILLUSTRATION_KEYS)[number]
  | "default"
  | "ledger"
  | "chart"
  | "vault"
  | "calendar";

type CanonicalKind = (typeof EMPTY_ILLUSTRATION_KEYS)[number];

const ALIAS_MAP: Record<EmptyIllustrationKind, CanonicalKind> = {
  transactions: "transactions",
  budgets: "budgets",
  goals: "goals",
  accounts: "accounts",
  networth: "networth",
  documents: "documents",
  debts: "debts",
  investments: "investments",
  subscriptions: "subscriptions",
  rules: "rules",
  household: "household",
  trips: "trips",
  tax: "tax",
  benchmarks: "benchmarks",
  achievements: "achievements",
  chat: "chat",
  search: "search",
  notifications: "notifications",
  bankImport: "bankImport",
  fire: "fire",
  default: "transactions",
  ledger: "transactions",
  chart: "networth",
  vault: "documents",
  calendar: "subscriptions",
};

const KIND_ACCENT: Record<CanonicalKind, IllustrationProps["accent"]> = {
  transactions: "primary",
  budgets: "amber",
  goals: "emerald",
  accounts: "primary",
  networth: "emerald",
  documents: "primary",
  debts: "emerald",
  investments: "primary",
  subscriptions: "amber",
  rules: "primary",
  household: "emerald",
  trips: "primary",
  tax: "amber",
  benchmarks: "primary",
  achievements: "emerald",
  chat: "primary",
  search: "primary",
  notifications: "emerald",
  bankImport: "primary",
  fire: "emerald",
};

export function EmptyIllustration({
  kind = "transactions",
  size = "md",
  breathe = true,
  className,
}: {
  kind?: EmptyIllustrationKind;
  size?: IllustrationProps["size"];
  breathe?: boolean;
  className?: string;
}) {
  const canonical = ALIAS_MAP[kind] ?? "transactions";
  const accent = KIND_ACCENT[canonical];
  useMotionSafe();

  return (
    <Illustration size={size} breathe={breathe} accent={accent} className={className}>
      {({ enabled, accentColor, pathTransition }) => {
        const strokeInit = enabled ? { pathLength: 0, opacity: 0.2 } : false;
        const strokeAnim = { pathLength: 1, opacity: 1 };

        return (
          <>
            {/* Architectural Ground Hairline & Soft Grid Accent */}
            <path d="M18 96H142" stroke="var(--ea-border-strong)" strokeWidth="1.5" />
            <path d="M26 22H34M30 18V26" stroke="var(--ea-border-strong)" strokeWidth="1.25" />

            {canonical === "transactions" ? (
              <>
                <motion.rect
                  x="34"
                  y="24"
                  width="92"
                  height="60"
                  rx="10"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M46 42H90M46 54H78M46 66H94"
                  stroke="var(--ea-ink-muted)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="108"
                  cy="54"
                  r="11"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.path
                  d="M104 54L107 57L113 51"
                  stroke="var(--color-accent-emerald)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "budgets" ? (
              <>
                <motion.path
                  d="M36 82A44 44 0 0 1 124 82"
                  stroke="var(--ea-border-strong)"
                  strokeWidth="1.5"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M40 82A40 40 0 0 1 108 53"
                  stroke={accentColor}
                  strokeWidth="1.75"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M80 82L104 56"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="80"
                  cy="82"
                  r="5"
                  fill="var(--ea-surface)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "goals" ? (
              <>
                <motion.path
                  d="M34 90L62 46L82 70L100 38L128 90Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M100 22V38"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M100 22L116 27L100 33"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="62"
                  cy="46"
                  r="3"
                  fill={accentColor}
                  stroke="none"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "accounts" ? (
              <>
                <motion.rect
                  x="32"
                  y="32"
                  width="76"
                  height="50"
                  rx="9"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M32 48H108"
                  stroke="var(--ea-border-strong)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.rect
                  x="86"
                  y="44"
                  width="44"
                  height="32"
                  rx="7"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="118"
                  cy="60"
                  r="3"
                  fill="var(--color-accent-emerald)"
                  stroke="none"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "networth" ? (
              <>
                <motion.rect
                  x="38"
                  y="62"
                  width="16"
                  height="26"
                  rx="4"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.rect
                  x="72"
                  y="48"
                  width="16"
                  height="40"
                  rx="4"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.rect
                  x="106"
                  y="32"
                  width="16"
                  height="56"
                  rx="4"
                  fill="var(--ea-surface-2)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.path
                  d="M36 50L78 34L118 20"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
                <motion.circle
                  cx="118"
                  cy="20"
                  r="3.5"
                  fill={accentColor}
                  stroke="var(--ea-surface)"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(4)}
                />
              </>
            ) : canonical === "documents" ? (
              <>
                <motion.rect
                  x="42"
                  y="24"
                  width="64"
                  height="62"
                  rx="9"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M84 24V40H106"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M54 50H84M54 62H78"
                  stroke="var(--ea-ink-muted)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.path
                  d="M110 46L128 53V66C128 76 119 83 110 86C101 83 92 76 92 66V53L110 46Z"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "debts" ? (
              <>
                <motion.path
                  d="M36 32H60V88H36Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M68 50H92V88H68Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M100 68H124V88H100Z"
                  fill="var(--ea-surface-2)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.path
                  d="M36 22C64 26 96 48 124 64"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
                <motion.circle
                  cx="128"
                  cy="66"
                  r="3.5"
                  fill={accentColor}
                  stroke="var(--ea-surface)"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(4)}
                />
              </>
            ) : canonical === "investments" ? (
              <>
                <motion.circle
                  cx="80"
                  cy="54"
                  r="30"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M80 54V24M80 54L106 69"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M80 24A30 30 0 0 1 106 69"
                  stroke={accentColor}
                  strokeWidth="2"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="80"
                  cy="54"
                  r="5"
                  fill="var(--ea-surface)"
                  stroke="var(--color-accent-emerald)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "subscriptions" ? (
              <>
                <motion.rect
                  x="38"
                  y="28"
                  width="84"
                  height="58"
                  rx="10"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M56 22V32M104 22V32M38 42H122"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M92 64A13 13 0 1 1 88 53"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.path
                  d="M85 49L90 54L84 58"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "rules" ? (
              <>
                <motion.circle
                  cx="42"
                  cy="56"
                  r="8"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M50 56H74M74 56L84 40H108M74 56L84 72H108"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.rect
                  x="108"
                  y="32"
                  width="18"
                  height="16"
                  rx="5"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.rect
                  x="108"
                  y="64"
                  width="18"
                  height="16"
                  rx="5"
                  fill="var(--ea-surface)"
                  stroke="var(--color-accent-emerald)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "household" ? (
              <>
                <motion.path
                  d="M36 52L80 22L124 52V86H36V52Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.circle
                  cx="68"
                  cy="62"
                  r="11"
                  fill="var(--ea-surface)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="92"
                  cy="62"
                  r="11"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : canonical === "trips" ? (
              <>
                <motion.circle
                  cx="44"
                  cy="70"
                  r="7"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M51 67C68 38 92 78 112 38"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="116"
                  cy="34"
                  r="8"
                  fill="var(--ea-surface)"
                  stroke="var(--color-accent-emerald)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="116"
                  cy="34"
                  r="2.5"
                  fill="var(--color-accent-emerald)"
                  stroke="none"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "tax" ? (
              <>
                <motion.rect
                  x="42"
                  y="24"
                  width="76"
                  height="64"
                  rx="10"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M62 72L98 40"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="64"
                  cy="44"
                  r="7"
                  fill="var(--ea-surface)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="96"
                  cy="68"
                  r="7"
                  fill="var(--ea-surface)"
                  stroke="var(--color-accent-emerald)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(3)}
                />
              </>
            ) : canonical === "benchmarks" ? (
              <>
                <motion.path
                  d="M28 84C52 84 58 30 80 30C102 30 108 84 132 84"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M94 24V88"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="94"
                  cy="49"
                  r="4"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : canonical === "achievements" ? (
              <>
                <motion.path
                  d="M80 22L108 36V64L80 78L52 64V36L80 22Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M68 50L76 58L94 40"
                  stroke={accentColor}
                  strokeWidth="1.75"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                {[0, 1, 2, 3, 4].map((dot) => (
                  <motion.circle
                    key={dot}
                    cx={56 + dot * 12}
                    cy="88"
                    r="2.5"
                    fill={dot < 3 ? accentColor : "var(--ea-border-strong)"}
                    stroke="none"
                    initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={pathTransition(2 + dot * 0.4)}
                  />
                ))}
              </>
            ) : canonical === "chat" ? (
              <>
                <motion.rect
                  x="32"
                  y="28"
                  width="64"
                  height="34"
                  rx="10"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.rect
                  x="64"
                  y="52"
                  width="64"
                  height="32"
                  rx="10"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M46 45H76M78 68H110"
                  stroke="var(--ea-ink-muted)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : canonical === "search" ? (
              <>
                <motion.circle
                  cx="72"
                  cy="52"
                  r="22"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M88 68L108 88"
                  stroke={accentColor}
                  strokeWidth="2"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M64 52H80M72 44V60"
                  stroke="var(--ea-ink-muted)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : canonical === "notifications" ? (
              <>
                <motion.path
                  d="M54 68V52C54 37.6 65.6 26 80 26C94.4 26 106 37.6 106 52V68L114 76H46L54 68Z"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M72 78C73.5 82 76.5 84 80 84C83.5 84 86.5 82 88 78"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="104"
                  cy="34"
                  r="5"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : canonical === "bankImport" ? (
              <>
                <motion.rect
                  x="44"
                  y="22"
                  width="72"
                  height="40"
                  rx="8"
                  fill="var(--ea-surface-2)"
                  stroke="currentColor"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M58 36H102M58 46H86"
                  stroke="var(--ea-ink-muted)"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.path
                  d="M80 62V84M70 76L80 86L90 76"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
              </>
            ) : (
              /* fire */
              <>
                <motion.path
                  d="M28 42H132"
                  stroke="var(--ea-border-strong)"
                  strokeDasharray="4 4"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(0)}
                />
                <motion.path
                  d="M32 86C58 84 78 66 96 42C106 30 116 24 128 20"
                  stroke={accentColor}
                  strokeWidth="1.75"
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(1)}
                />
                <motion.circle
                  cx="96"
                  cy="42"
                  r="4"
                  fill="var(--ea-surface)"
                  stroke={accentColor}
                  initial={strokeInit}
                  animate={strokeAnim}
                  transition={pathTransition(2)}
                />
                <motion.circle
                  cx="128"
                  cy="20"
                  r="3.5"
                  fill={accentColor}
                  stroke="none"
                  initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={pathTransition(3)}
                />
              </>
            )}
          </>
        );
      }}
    </Illustration>
  );
}
