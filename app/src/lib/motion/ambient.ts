/**
 * Explicit M1 Ambient Motion Allowlist ("Frequency & Timing discipline").
 * Every looping / `repeat: Infinity` animation in app/src must be registered here,
 * gated by viewport visibility (`useInViewOnce` or `[data-ambient][data-visible="false"]`)
 * and `useMotionSafe` / reduced-motion CSS guards, with at most 4 ambient animations
 * active simultaneously in one viewport.
 */

export interface AmbientAnimationSpec {
  id: string;
  file: string;
  purpose: string;
  rotationOnlyLinear?: boolean;
}

export const MAX_ACTIVE_AMBIENT_IN_VIEWPORT = 4;

export const AMBIENT_ANIMATIONS: readonly AmbientAnimationSpec[] = [
  {
    id: "flow-diagram-pulse",
    file: "src/components/illustrations/FlowDiagram.tsx",
    purpose: "Subtle curved energy packet trace along the three-stage ingestion flow diagram when visible.",
  },
  {
    id: "feature-diagram-orbs",
    file: "src/components/illustrations/FeatureDiagram.tsx",
    purpose: "Curved Bezier orb relay waves through the EasyAssets Kernel with 1.66s rest cadence when visible.",
  },
  {
    id: "progress-indeterminate",
    file: "src/components/ui/ProgressBar.tsx",
    purpose: "Indeterminate scan highlight only when ProgressBar is explicitly indeterminate and visible.",
  },
  {
    id: "blocks-marquee",
    file: "src/components/ui/Marquee.tsx",
    purpose: "Continuous currency badge ticker inside /blocks catalogue when visible in viewport.",
  },
  {
    id: "aurora-ambient",
    file: "src/app/page.tsx",
    purpose: "Slow atmospheric gold-emerald aurora drift in landing hero, paused offscreen and stopped under reduced motion.",
  },
] as const;

export const AMBIENT_ALLOWED_FILES = new Set(AMBIENT_ANIMATIONS.map((a) => a.file));
