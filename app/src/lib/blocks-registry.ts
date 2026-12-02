export type BlockCategory =
  | "Inputs & Controls"
  | "Layout & Navigation"
  | "Feedback & Motion"
  | "Data Display";

export interface BlockCatalogueEntry {
  id: string;
  name: string;
  category: BlockCategory;
  status: "stable" | "beta";
  importPath: string;
  description: string;
  code: string;
}

export const BLOCK_CATALOGUE: ReadonlyArray<BlockCatalogueEntry> = [
  {
    id: "button",
    name: "Button & IconButton",
    category: "Inputs & Controls",
    status: "stable",
    importPath: "@/components/ui/Button",
    description: "Tactile action button with sheen, spinner width-lock, Peak success check seal, and Fitts's law hit-area expansion.",
    code: `<Button variant="primary" sheen success={saved} successLabel="Saved">
  Save Entry
</Button>`,
  },
  {
    id: "toggle",
    name: "Toggle Switch",
    category: "Inputs & Controls",
    status: "stable",
    importPath: "@/components/ui/Toggle",
    description: "Squash-and-stretch droplet thumb with emerald MicroBurst on activation and interruptible spring reversal.",
    code: `<Toggle
  checked={enabled}
  onChange={setEnabled}
  label="Auto-rollover unused budget"
/>`,
  },
  {
    id: "segmented-control",
    name: "Segmented Control",
    category: "Layout & Navigation",
    status: "stable",
    importPath: "@/components/ui/SegmentedControl",
    description: "Shared layoutId pill switcher with travel-proportional horizontal stretch.",
    code: `<SegmentedControl
  layoutId="period-switch"
  value={period}
  onChange={setPeriod}
  options={[
    { value: "month", label: "Month" },
    { value: "quarter", label: "Quarter" },
    { value: "year", label: "Year" },
  ]}
/>`,
  },
  {
    id: "tabs",
    name: "Tabs",
    category: "Layout & Navigation",
    status: "stable",
    importPath: "@/components/ui/Tabs",
    description: "Keyboard-accessible tablist with spring active surface and optional count badges.",
    code: `<Tabs
  layoutId="demo-tabs"
  value={tab}
  onChange={setTab}
  items={[
    { id: "overview", label: "Overview" },
    { id: "breakdown", label: "Breakdown", badge: 4 },
  ]}
/>`,
  },
  {
    id: "accordion",
    name: "Accordion",
    category: "Layout & Navigation",
    status: "stable",
    importPath: "@/components/ui/Accordion",
    description: "Smooth height-animated collapsible disclosure list supporting single or multi-open modes.",
    code: `<Accordion
  defaultOpenId="fx"
  items={[
    { id: "fx", title: "Live FX Conversion", content: "Synced hourly across 10 currencies." },
    { id: "aes", title: "AES-256-GCM Vault", content: "Sensitive fields encrypted at rest." },
  ]}
/>`,
  },
  {
    id: "slider",
    name: "Slider",
    category: "Inputs & Controls",
    status: "stable",
    importPath: "@/components/ui/Slider",
    description: "Accessible range input with live tabular value readout and crisp primary fill track.",
    code: `<Slider
  label="Monthly Savings Target"
  min={5000}
  max={100000}
  step={5000}
  value={target}
  onChange={setTarget}
  formatValue={(v) => \`৳\${v.toLocaleString()}\`}
/>`,
  },
  {
    id: "input-otp",
    name: "Input OTP",
    category: "Inputs & Controls",
    status: "stable",
    importPath: "@/components/ui/InputOtp",
    description: "6-digit TOTP verification input with auto-advance, paste fill, and exaggerated error shake.",
    code: `<InputOtp
  label="Authenticator Code"
  value={otp}
  onChange={setOtp}
/>`,
  },
  {
    id: "avatar",
    name: "Avatar & AvatarGroup",
    category: "Data Display",
    status: "stable",
    importPath: "@/components/ui/Avatar",
    description: "Initials or portrait avatar with status indicator and stacked household/trip group rings.",
    code: `<AvatarGroup
  people={[
    { name: "Tariq Rahman" },
    { name: "Nadia Karim" },
    { name: "Amina Chowdhury" },
  ]}
/>`,
  },
  {
    id: "hover-card",
    name: "Hover Card",
    category: "Feedback & Motion",
    status: "stable",
    importPath: "@/components/ui/HoverCard",
    description: "Origin-aware popover preview on hover or keyboard focus for account or merchant context.",
    code: `<HoverCard
  trigger={<Badge tone="primary">Pro Intelligence</Badge>}
  content={<p>Includes unlimited FX wallets, receipt OCR, and PDF/Excel exports.</p>}
/>`,
  },
  {
    id: "carousel",
    name: "Carousel",
    category: "Layout & Navigation",
    status: "stable",
    importPath: "@/components/ui/Carousel",
    description: "Directional spring slide deck with indicator pills and expanded-hit prev/next controls.",
    code: `<Carousel
  slides={[
    { id: "s1", content: <p>Slide 1: Net Worth Velocity</p> },
    { id: "s2", content: <p>Slide 2: FIRE Horizon</p> },
  ]}
/>`,
  },
  {
    id: "marquee",
    name: "Marquee",
    category: "Data Display",
    status: "stable",
    importPath: "@/components/ui/Marquee",
    description: "GPU-translated ticker strip that cleanly collapses into a static wrap grid under reduced motion.",
    code: `<Marquee
  items={[
    <Badge key="bdt" tone="emerald">BDT ৳</Badge>,
    <Badge key="usd" tone="primary">USD $</Badge>,
    <Badge key="eur" tone="neutral">EUR €</Badge>,
  ]}
/>`,
  },
  {
    id: "peak-completion",
    name: "Peak Completion Banner",
    category: "Feedback & Motion",
    status: "stable",
    importPath: "@/components/ui/PeakSuccess",
    description: "Peak-end rule celebration surface with SVG path-draw checkmark seal and follow-through action.",
    code: `<PeakCompletionBanner
  show={done}
  title="Vault configured"
  subtitle="All 4 onboarding steps verified."
/>`,
  },
  {
    id: "progress-bar",
    name: "Progress Bar",
    category: "Data Display",
    status: "stable",
    importPath: "@/components/ui/ProgressBar",
    description: "Smooth animated capacity/goal progress bar with optional percentage label and semantic tones.",
    code: `<ProgressBar value={72} max={100} tone="emerald" showLabel />`,
  },
  {
    id: "stat-card",
    name: "Stat Card",
    category: "Data Display",
    status: "stable",
    importPath: "@/components/ui/StatCard",
    description: "KPI card with Smooth-out AnimatedCounter, follow-through icon/delta strip, and optional Solid Drawing 3D tilt.",
    code: `<StatCard
  label="Net Worth"
  value={1420500}
  currency="BDT"
  delta="+8.4%"
  deltaTone="emerald"
/>`,
  },
];
