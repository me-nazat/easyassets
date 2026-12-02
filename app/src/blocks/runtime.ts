import type { ComponentType } from "react";
import type { BlockMeta } from "./types";

export interface RuntimeBlockEntry {
  frame: BlockMeta["frame"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loader: () => Promise<ComponentType<any>>;
}

/**
 * Lightweight runtime loader map for BlockRenderer so production routes do not
 * bundle all 41 `.meta.ts` documentation objects into client route JS.
 */
export const BLOCK_RUNTIME: Readonly<Record<string, RuntimeBlockEntry>> = {
  accordion: { frame: "flow", loader: () => import("@/components/blocks/accordion").then((m) => m.AccordionBlock) },
  avatar: { frame: "flow", loader: () => import("@/components/blocks/avatar").then((m) => m.AvatarBlock) },
  badge: { frame: "flow", loader: () => import("@/components/blocks/badge").then((m) => m.BadgeBlock) },
  button: { frame: "flow", loader: () => import("@/components/blocks/button").then((m) => m.ButtonBlock) },
  calendar: { frame: "card", loader: () => import("@/components/blocks/calendar").then((m) => m.CalendarBlock) },
  carousel: { frame: "panel", loader: () => import("@/components/blocks/carousel").then((m) => m.CarouselBlock) },
  "chart-area-gradient": { frame: "panel", loader: () => import("@/components/blocks/chart-area-gradient").then((m) => m.ChartAreaGradientBlock) },
  "chart-bar-active": { frame: "panel", loader: () => import("@/components/blocks/chart-bar-active").then((m) => m.ChartBarActiveBlock) },
  "chart-radar-dots": { frame: "panel", loader: () => import("@/components/blocks/chart-radar-dots").then((m) => m.ChartRadarDotsBlock) },
  "chart-radial-text": { frame: "panel", loader: () => import("@/components/blocks/chart-radial-text").then((m) => m.ChartRadialTextBlock) },
  corners: { frame: "card", loader: () => import("@/components/blocks/corners").then((m) => m.CornersBlock) },
  figure: { frame: "card", loader: () => import("@/components/blocks/figure").then((m) => m.FigureBlock) },
  fraction: { frame: "card", loader: () => import("@/components/blocks/fraction").then((m) => m.FractionBlock) },
  gather: { frame: "panel", loader: () => import("@/components/blocks/gather").then((m) => m.GatherBlock) },
  grid: { frame: "flow", loader: () => import("@/components/blocks/grid").then((m) => m.GridBlock) },
  "hover-card": { frame: "flow", loader: () => import("@/components/blocks/hover-card").then((m) => m.HoverCardBlock) },
  "input-group": { frame: "flow", loader: () => import("@/components/blocks/input-group").then((m) => m.InputGroupBlock) },
  "input-otp": { frame: "flow", loader: () => import("@/components/blocks/input-otp").then((m) => m.InputOtpBlock) },
  "line-chart": { frame: "panel", loader: () => import("@/components/blocks/line-chart").then((m) => m.LineChartBlock) },
  link: { frame: "flow", loader: () => import("@/components/blocks/link").then((m) => m.LinkBlock) },
  marquee: { frame: "bleed", loader: () => import("@/components/blocks/marquee").then((m) => m.MarqueeBlock) },
  measure: { frame: "card", loader: () => import("@/components/blocks/measure").then((m) => m.MeasureBlock) },
  melody: { frame: "panel", loader: () => import("@/components/blocks/melody").then((m) => m.MelodyBlock) },
  meter: { frame: "card", loader: () => import("@/components/blocks/meter").then((m) => m.MeterBlock) },
  "navigation-menu": { frame: "flow", loader: () => import("@/components/blocks/navigation-menu").then((m) => m.NavigationMenuBlock) },
  note: { frame: "panel", loader: () => import("@/components/blocks/note").then((m) => m.NoteBlock) },
  progress: { frame: "flow", loader: () => import("@/components/blocks/progress").then((m) => m.ProgressBlock) },
  "radial-chart": { frame: "panel", loader: () => import("@/components/blocks/radial-chart").then((m) => m.RadialChartBlock) },
  "radio-group": { frame: "panel", loader: () => import("@/components/blocks/radio-group").then((m) => m.RadioGroupBlock) },
  "reading-trail": { frame: "flow", loader: () => import("@/components/blocks/reading-trail").then((m) => m.ReadingTrailBlock) },
  reverb: { frame: "card", loader: () => import("@/components/blocks/reverb").then((m) => m.ReverbBlock) },
  rows: { frame: "panel", loader: () => import("@/components/blocks/rows").then((m) => m.RowsBlock) },
  skeleton: { frame: "panel", loader: () => import("@/components/blocks/skeleton").then((m) => m.SkeletonBlock) },
  slider: { frame: "flow", loader: () => import("@/components/blocks/slider").then((m) => m.SliderBlock) },
  spinner: { frame: "flow", loader: () => import("@/components/blocks/spinner").then((m) => m.SpinnerBlock) },
  switch: { frame: "flow", loader: () => import("@/components/blocks/switch").then((m) => m.SwitchBlock) },
  tabs: { frame: "flow", loader: () => import("@/components/blocks/tabs").then((m) => m.TabsBlock) },
  "text-ribbon": { frame: "bleed", loader: () => import("@/components/blocks/text-ribbon").then((m) => m.TextRibbonBlock) },
  toast: { frame: "card", loader: () => import("@/components/blocks/toast").then((m) => m.ToastBlock) },
  "toggle-group": { frame: "flow", loader: () => import("@/components/blocks/toggle-group").then((m) => m.ToggleGroupBlock) },
  "word-relay": { frame: "flow", loader: () => import("@/components/blocks/word-relay").then((m) => m.WordRelayBlock) },
};
