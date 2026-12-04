export type PrincipleSurface =
  | "button"
  | "menu"
  | "modal"
  | "sheet"
  | "list"
  | "chart"
  | "scroll"
  | "form"
  | "navigation"
  | "feedback"
  | "surface";

export type PrincipleSuppressionContext =
  | "reduced-motion"
  | "pointer-coarse"
  | "high-frequency-action"
  | "off-screen"
  | "during-scroll"
  | "low-end-device";

export const MOTION_DURATION_TIERS = {
  /** Tactile micro-feedback: button press, hover, focus ring, tooltip fade (100–220 ms). */
  micro: { minMs: 100, maxMs: 220 },
  /** Controls & overlay panels: toggles, selects, dropdowns, modals, sheets (240–450 ms). */
  controlPanel: { minMs: 240, maxMs: 450 },
  /** Section & route reveals: staggered grids, view crossfades, scroll reveals (600–1000 ms). */
  reveal: { minMs: 600, maxMs: 1000 },
  /** Hero & chart choreography: landing showcase, SVG line draws, gauge sweeps (up to 1500 ms). */
  heroChart: { minMs: 600, maxMs: 1500 },
} as const;

export interface MotionPrinciple {
  /** 1..19 */
  id: number;
  /** kebab-case stable key, e.g. "origin-awareness" */
  key: string;
  name: string;
  /** the rule, verbatim from the reference */
  rule: string;
  /** why it matters, in one sentence, for a finance product */
  rationale: string;
  /** the measurable thresholds that enforce it */
  tokens: {
    /** max ms for a micro-interaction triggered by this principle */
    maxDurationMs?: number;
    /** min ms for a micro-interaction triggered by this principle */
    minDurationMs?: number;
    /** calibrated duration tiers for micro, control/panel, reveal, and hero/chart motion */
    tiers?: typeof MOTION_DURATION_TIERS;
    /** per-item delay for staggered sequences */
    staggerMs?: number;
    /** total budget for a staggered sequence */
    staggerTotalMs?: number;
    /** spring configuration where a spring is the correct instrument */
    spring?: { stiffness: number; damping: number; mass: number };
    /** overshoot / squash amplitudes */
    amplitude?: number;
  };
  /** where this principle is allowed to apply */
  appliesTo: PrincipleSurface[];
  /** contexts where the principle must be deliberately suppressed */
  forbiddenWhen: PrincipleSuppressionContext[];
  /** a machine-checkable assertion, evaluated by the motion linter */
  verify: {
    kind: "duration" | "spring" | "stagger" | "origin" | "amplitude" | "count" | "none";
    value?: number;
  };
}

export const PRINCIPLES: readonly MotionPrinciple[] = [
  {
    id: 1,
    key: "exaggeration",
    name: "Exaggeration",
    rule: "Push it further than real life. A wrong passcode shakes the whole lock.",
    rationale: "Failed PINs, bad TOTP codes, and rejected ledger transfers must warn immediately across the entire container so users never overlook an unsaved payment.",
    tokens: { maxDurationMs: 280, amplitude: 8 },
    appliesTo: ["form", "modal", "feedback"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "amplitude", value: 8 },
  },
  {
    id: 2,
    key: "origin-awareness",
    name: "Origin awareness",
    rule: "Stuff should grow out of whatever you tapped, not pop in from nowhere.",
    rationale: "Keeping popovers, quick-add dialogs, and detail sheets visually tethered to the tapped wallet or entry prevents disorientation inside dense multi-account tables.",
    tokens: { maxDurationMs: 280, spring: { stiffness: 320, damping: 28, mass: 0.9 } },
    appliesTo: ["modal", "menu", "sheet", "feedback"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "origin", value: 1 },
  },
  {
    id: 3,
    key: "staggering",
    name: "Staggering",
    rule: "Bring things in one after another, not all at once.",
    rationale: "Short directional cadences (<= 90 ms per step, <= 1000 ms total sequence) let the eye scan KPI totals before drilling into transaction rows without delaying urgent data.",
    tokens: { staggerMs: 60, staggerTotalMs: 1000, spring: { stiffness: 360, damping: 32, mass: 0.85 } },
    appliesTo: ["list", "navigation", "surface"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action", "off-screen"],
    verify: { kind: "stagger", value: 90 },
  },
  {
    id: 4,
    key: "squash-and-stretch",
    name: "Squash and stretch",
    rule: "Let it squish and stretch so it feels soft, not stiff.",
    rationale: "Subtle sub-6% compliance on toggles, pills, and tactile triggers confirms physical actuation in one-handed mobile banking sessions without looking childish.",
    tokens: { maxDurationMs: 220, spring: { stiffness: 480, damping: 30, mass: 0.7 }, amplitude: 0.06 },
    appliesTo: ["button", "navigation", "form"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "amplitude", value: 0.06 },
  },
  {
    id: 5,
    key: "rubber-banding",
    name: "Rubber banding",
    rule: "Pull past the end and it stretches, then springs back.",
    rationale: "Soft elastic resistance at the bounds of sheets, category menus, and transaction drawers signals list limits clearly without a jarring dead stop.",
    tokens: { spring: { stiffness: 380, damping: 30, mass: 0.85 }, amplitude: 28 },
    appliesTo: ["scroll", "sheet", "menu", "modal"],
    forbiddenWhen: ["reduced-motion", "low-end-device"],
    verify: { kind: "spring", value: 380 },
  },
  {
    id: 6,
    key: "doherty-threshold",
    name: "Doherty threshold",
    rule: "Answer in under 400 ms or it feels like you're waiting.",
    rationale: "People logging a ৳450 coffee or searching a receipt between meetings expect instant local acknowledgement before background persistence finishes.",
    tokens: { maxDurationMs: 400, minDurationMs: 0 },
    appliesTo: ["button", "form", "list", "navigation", "feedback"],
    forbiddenWhen: ["off-screen"],
    verify: { kind: "duration", value: 400 },
  },
  {
    id: 7,
    key: "anticipation",
    name: "Anticipation",
    rule: "A little wind-up first tells you what's about to happen.",
    rationale: "A brief 75 ms pullback on high-consequence financial submits and transfers signals intent cleanly while letting users cancel by releasing off-target.",
    tokens: { minDurationMs: 60, maxDurationMs: 120, spring: { stiffness: 520, damping: 32, mass: 0.75 }, amplitude: 0.04 },
    appliesTo: ["button", "form"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "duration", value: 120 },
  },
  {
    id: 8,
    key: "fittss-law",
    name: "Fitts's law",
    rule: "Bigger and closer is faster to hit. Put the button near the cursor.",
    rationale: "Expanding inline table row targets to 44 px and anchoring Quick Add inside thumb reach makes logging daily expenses reliable on crowded commutes.",
    tokens: { amplitude: 44 },
    appliesTo: ["button", "navigation", "menu"],
    forbiddenWhen: ["during-scroll"],
    verify: { kind: "count", value: 44 },
  },
  {
    id: 9,
    key: "slow-in-slow-out",
    name: "Slow in, slow out",
    rule: "Nothing real starts or stops instantly. Ease in, ease out.",
    rationale: "Asymmetric organic deceleration lets counters, draw-on sparklines, and floating labels settle calmly onto exact currency digits instead of snapping mechanically.",
    tokens: { minDurationMs: 120, maxDurationMs: 280 },
    appliesTo: ["surface", "chart", "form", "feedback"],
    forbiddenWhen: ["reduced-motion"],
    verify: { kind: "duration", value: 280 },
  },
  {
    id: 10,
    key: "hicks-law",
    name: "Hick's law",
    rule: "Fewer choices, faster picks. A short menu gets tapped quicker.",
    rationale: "Limiting simultaneous sidebar links to a single active disclosure group (<= 9 choices) and indexing the 27 routes in ⌘K cuts cognitive friction.",
    tokens: { amplitude: 9 },
    appliesTo: ["navigation", "menu"],
    forbiddenWhen: ["off-screen"],
    verify: { kind: "count", value: 9 },
  },
  {
    id: 11,
    key: "follow-through",
    name: "Follow-through",
    rule: "The details keep moving a beat after the main thing stops.",
    rationale: "Offsetting category chips, delta badges, and confirmation totals by 70 ms gives summary cards layered visual hierarchy rather than static flatness.",
    tokens: { minDurationMs: 60, maxDurationMs: 120, spring: { stiffness: 420, damping: 30, mass: 0.8 } },
    appliesTo: ["surface", "modal", "feedback"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action", "during-scroll"],
    verify: { kind: "duration", value: 120 },
  },
  {
    id: 12,
    key: "arcs",
    name: "Arcs",
    rule: "Real things move in curves, not straight lines.",
    rationale: "Routing goal contributions and celebratory feedback tokens along natural quadratic Bézier curves keeps spatial transfers unmistakable across dense grids.",
    tokens: { maxDurationMs: 280, spring: { stiffness: 340, damping: 26, mass: 0.9 } },
    appliesTo: ["feedback", "button", "menu"],
    forbiddenWhen: ["reduced-motion", "pointer-coarse"],
    verify: { kind: "duration", value: 280 },
  },
  {
    id: 13,
    key: "von-restorff-effect",
    name: "Von Restorff effect",
    rule: "The one that looks different gets noticed. Make your pick stand out.",
    rationale: "Isolating the top debt payoff target or primary CTA while subduing destructive controls guides users toward the highest-leverage financial move.",
    tokens: { amplitude: 1 },
    appliesTo: ["surface", "button", "list"],
    forbiddenWhen: ["off-screen"],
    verify: { kind: "none" },
  },
  {
    id: 14,
    key: "timing",
    name: "Timing",
    rule: "Too slow feels laggy, too fast feels jumpy. Keep it under 300 ms.",
    rationale: "Tiered envelopes keep micro-feedback crisp (100–220 ms) and control/panel transitions responsive (240–450 ms) while giving section reveals (600–1000 ms) and hero/chart choreography (<= 1500 ms) measured poise.",
    tokens: { minDurationMs: 100, maxDurationMs: 450, tiers: MOTION_DURATION_TIERS },
    appliesTo: ["button", "menu", "form", "feedback", "navigation"],
    forbiddenWhen: ["off-screen"],
    verify: { kind: "duration", value: 450 },
  },
  {
    id: 15,
    key: "interruptible-motion",
    name: "Interruptible motion",
    rule: "Let people change their mind mid-animation. A tap reverses it.",
    rationale: "Spring-driven press states and non-blocking popLayout exits guarantee rapid period toggling or drawer dismissals respond immediately to course corrections.",
    tokens: { spring: { stiffness: 460, damping: 32, mass: 0.75 } },
    appliesTo: ["button", "sheet", "modal", "navigation", "surface"],
    forbiddenWhen: ["reduced-motion"],
    verify: { kind: "spring", value: 460 },
  },
  {
    id: 16,
    key: "secondary-action",
    name: "Secondary action",
    rule: "A small extra motion backs up the main one. The heart bursts.",
    rationale: "Pairing bill settlements, toggles, and goal deposits with a tiny peripheral radial spark reinforces financial completion without blocking the next tap.",
    tokens: { maxDurationMs: 280, spring: { stiffness: 440, damping: 24, mass: 0.75 } },
    appliesTo: ["button", "feedback"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "duration", value: 280 },
  },
  {
    id: 17,
    key: "solid-drawing",
    name: "Solid drawing",
    rule: "Give flat UI some depth. The cover tilts toward your cursor.",
    rationale: "Subtle 3.5° perspective tilt and contact shadow depth distinguish elevated net-worth vaults and pricing tiers cleanly without distracting blur.",
    tokens: { spring: { stiffness: 260, damping: 26, mass: 0.9 }, amplitude: 4 },
    appliesTo: ["surface"],
    forbiddenWhen: ["reduced-motion", "pointer-coarse", "during-scroll"],
    verify: { kind: "amplitude", value: 4 },
  },
  {
    id: 18,
    key: "frequency-of-use",
    name: "Frequency of use",
    rule: "If people do it 50 times a day, skip the animation.",
    rationale: "Power users opening Quick Log, Command Palette, or the ledger dozens of times per week bypass entrance staggers and play instant state switches.",
    tokens: { amplitude: 20 },
    appliesTo: ["button", "modal", "list", "navigation"],
    forbiddenWhen: ["low-end-device"],
    verify: { kind: "count", value: 20 },
  },
  {
    id: 19,
    key: "peak-end-rule",
    name: "Peak-end rule",
    rule: "People judge the experience by its most intense moment and its ending, not by the average.",
    rationale: "Saving your first budget, funding a goal 100%, or locking 2FA earns a clear climax seal followed by a calm closing resolution that builds trust.",
    tokens: { maxDurationMs: 300, spring: { stiffness: 380, damping: 24, mass: 0.85 } },
    appliesTo: ["feedback", "modal", "form"],
    forbiddenWhen: ["reduced-motion", "high-frequency-action"],
    verify: { kind: "spring", value: 380 },
  },
] as const;

export const PRINCIPLE_BY_KEY: Record<string, MotionPrinciple> = Object.fromEntries(
  PRINCIPLES.map((entry) => [entry.key, entry])
);

export function principle(key: string): MotionPrinciple {
  const found = PRINCIPLE_BY_KEY[key];
  if (!found) {
    throw new Error(`Unknown motion principle key: "${key}"`);
  }
  return found;
}
