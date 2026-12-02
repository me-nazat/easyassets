/**
 * Explicit M1 Ambient Motion Allowlist ("Frequency & Timing discipline").
 * Every `repeat: Infinity` in app/src must be registered here, gated by
 * `useInViewOnce` (pauses off-screen) and `useMotionSafe`, and at most
 * 2 ambient animations may run simultaneously in one viewport.
 */

export interface AmbientAnimationSpec {
  id: string;
  file: string;
  purpose: string;
  rotationOnlyLinear?: boolean;
}

export const MAX_ACTIVE_AMBIENT_IN_VIEWPORT = 2;

export const AMBIENT_ANIMATIONS: readonly AmbientAnimationSpec[] = [
  {
    id: "flow-diagram-pulse",
    file: "src/components/illustrations/FlowDiagram.tsx",
    purpose: "Subtle curved energy packet trace along the three-stage ingestion flow diagram when visible.",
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
] as const;

export const AMBIENT_ALLOWED_FILES = new Set(AMBIENT_ANIMATIONS.map((a) => a.file));
