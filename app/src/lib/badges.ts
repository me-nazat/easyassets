export interface BadgeDefinition {
  key: string;
  title: string;
  description: string;
  tier: "Bronze" | "Silver" | "Gold" | "Platinum";
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  { key: "first_tx", title: "First Ledger Entry", description: "Logged your first transaction in EasyAssets.", tier: "Bronze" },
  { key: "ten_tx", title: "Consistent Tracker", description: "Recorded 10+ transactions.", tier: "Bronze" },
  { key: "first_budget", title: "Budget Architect", description: "Set your first category spending guardrail.", tier: "Bronze" },
  { key: "budget_master", title: "On-Track Steward", description: "Kept every active category under budget.", tier: "Silver" },
  { key: "first_goal", title: "Goal Setter", description: "Created a dedicated savings milestone.", tier: "Bronze" },
  { key: "goal_funded", title: "Milestone Reached", description: "Fully funded a savings target.", tier: "Gold" },
  { key: "nw_100k", title: "1 Lakh Club", description: "Reached 100,000+ in net assets.", tier: "Silver" },
  { key: "nw_1m", title: "10 Lakh Milestone", description: "Reached 1,000,000+ in net assets.", tier: "Gold" },
  { key: "nw_25l", title: "25 Lakh Reserve", description: "Reached 2,500,000+ in net assets.", tier: "Platinum" },
  { key: "security_2fa", title: "Vault Hardened", description: "Enabled two-factor authentication.", tier: "Silver" },
  { key: "passkey_ready", title: "Biometric Ready", description: "Registered a WebAuthn passkey.", tier: "Gold" },
  { key: "ai_coach", title: "Guided Strategist", description: "Consulted the EasyAssets AI Coach.", tier: "Bronze" },
  { key: "recurring_guard", title: "Subscription Auditor", description: "Tracked recurring commitments and subscriptions.", tier: "Silver" },
  { key: "tour_planner", title: "Trip Architect", description: "Planned a collaborative group trip ledger.", tier: "Silver" },
  { key: "savings_streak_7", title: "7-Day Momentum", description: "Sustained a 7-day active wealth tracking streak.", tier: "Platinum" },
];

export type UserLevelTier = "Bronze" | "Silver" | "Gold" | "Platinum";

export function computeUserTier(unlockedCount: number): UserLevelTier {
  if (unlockedCount >= 11) return "Platinum";
  if (unlockedCount >= 7) return "Gold";
  if (unlockedCount >= 3) return "Silver";
  return "Bronze";
}
