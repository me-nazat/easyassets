import type { ComponentType } from "react";
import type { BlockCategory, BlockMeta, LazyBlockEntry } from "./types";

import { accordionMeta } from "@/components/blocks/accordion.meta";
import { avatarMeta } from "@/components/blocks/avatar.meta";
import { badgeMeta } from "@/components/blocks/badge.meta";
import { buttonMeta } from "@/components/blocks/button.meta";
import { calendarMeta } from "@/components/blocks/calendar.meta";
import { carouselMeta } from "@/components/blocks/carousel.meta";
import { chartAreaGradientMeta } from "@/components/blocks/chart-area-gradient.meta";
import { chartBarActiveMeta } from "@/components/blocks/chart-bar-active.meta";
import { chartRadarDotsMeta } from "@/components/blocks/chart-radar-dots.meta";
import { chartRadialTextMeta } from "@/components/blocks/chart-radial-text.meta";
import { cornersMeta } from "@/components/blocks/corners.meta";
import { figureMeta } from "@/components/blocks/figure.meta";
import { fractionMeta } from "@/components/blocks/fraction.meta";
import { gatherMeta } from "@/components/blocks/gather.meta";
import { gridMeta } from "@/components/blocks/grid.meta";
import { hoverCardMeta } from "@/components/blocks/hover-card.meta";
import { inputGroupMeta } from "@/components/blocks/input-group.meta";
import { inputOtpMeta } from "@/components/blocks/input-otp.meta";
import { lineChartMeta } from "@/components/blocks/line-chart.meta";
import { linkMeta } from "@/components/blocks/link.meta";
import { marqueeMeta } from "@/components/blocks/marquee.meta";
import { measureMeta } from "@/components/blocks/measure.meta";
import { melodyMeta } from "@/components/blocks/melody.meta";
import { meterMeta } from "@/components/blocks/meter.meta";
import { navigationMenuMeta } from "@/components/blocks/navigation-menu.meta";
import { noteMeta } from "@/components/blocks/note.meta";
import { progressMeta } from "@/components/blocks/progress.meta";
import { radialChartMeta } from "@/components/blocks/radial-chart.meta";
import { radioGroupMeta } from "@/components/blocks/radio-group.meta";
import { readingTrailMeta } from "@/components/blocks/reading-trail.meta";
import { reverbMeta } from "@/components/blocks/reverb.meta";
import { rowsMeta } from "@/components/blocks/rows.meta";
import { skeletonMeta } from "@/components/blocks/skeleton.meta";
import { sliderMeta } from "@/components/blocks/slider.meta";
import { spinnerMeta } from "@/components/blocks/spinner.meta";
import { switchMeta } from "@/components/blocks/switch.meta";
import { tabsMeta } from "@/components/blocks/tabs.meta";
import { textRibbonMeta } from "@/components/blocks/text-ribbon.meta";
import { toastMeta } from "@/components/blocks/toast.meta";
import { toggleGroupMeta } from "@/components/blocks/toggle-group.meta";
import { wordRelayMeta } from "@/components/blocks/word-relay.meta";

function entry<P>(
  meta: BlockMeta<P>,
  importName: string,
  loader: () => Promise<ComponentType<P>>
): LazyBlockEntry<Record<string, unknown>> {
  return {
    meta: meta as BlockMeta<Record<string, unknown>>,
    importName,
    filePath: `src/components/blocks/${meta.id}.tsx`,
    loader: loader as () => Promise<ComponentType<Record<string, unknown>>>,
  };
}

export const BLOCK_MANIFEST: ReadonlyArray<LazyBlockEntry<Record<string, unknown>>> = [
  entry(accordionMeta, "AccordionBlock", () => import("@/components/blocks/accordion").then((m) => m.AccordionBlock)),
  entry(avatarMeta, "AvatarBlock", () => import("@/components/blocks/avatar").then((m) => m.AvatarBlock)),
  entry(badgeMeta, "BadgeBlock", () => import("@/components/blocks/badge").then((m) => m.BadgeBlock)),
  entry(buttonMeta, "ButtonBlock", () => import("@/components/blocks/button").then((m) => m.ButtonBlock)),
  entry(calendarMeta, "CalendarBlock", () => import("@/components/blocks/calendar").then((m) => m.CalendarBlock)),
  entry(carouselMeta, "CarouselBlock", () => import("@/components/blocks/carousel").then((m) => m.CarouselBlock)),
  entry(chartAreaGradientMeta, "ChartAreaGradientBlock", () => import("@/components/blocks/chart-area-gradient").then((m) => m.ChartAreaGradientBlock)),
  entry(chartBarActiveMeta, "ChartBarActiveBlock", () => import("@/components/blocks/chart-bar-active").then((m) => m.ChartBarActiveBlock)),
  entry(chartRadarDotsMeta, "ChartRadarDotsBlock", () => import("@/components/blocks/chart-radar-dots").then((m) => m.ChartRadarDotsBlock)),
  entry(chartRadialTextMeta, "ChartRadialTextBlock", () => import("@/components/blocks/chart-radial-text").then((m) => m.ChartRadialTextBlock)),
  entry(cornersMeta, "CornersBlock", () => import("@/components/blocks/corners").then((m) => m.CornersBlock)),
  entry(figureMeta, "FigureBlock", () => import("@/components/blocks/figure").then((m) => m.FigureBlock)),
  entry(fractionMeta, "FractionBlock", () => import("@/components/blocks/fraction").then((m) => m.FractionBlock)),
  entry(gatherMeta, "GatherBlock", () => import("@/components/blocks/gather").then((m) => m.GatherBlock)),
  entry(gridMeta, "GridBlock", () => import("@/components/blocks/grid").then((m) => m.GridBlock)),
  entry(hoverCardMeta, "HoverCardBlock", () => import("@/components/blocks/hover-card").then((m) => m.HoverCardBlock)),
  entry(inputGroupMeta, "InputGroupBlock", () => import("@/components/blocks/input-group").then((m) => m.InputGroupBlock)),
  entry(inputOtpMeta, "InputOtpBlock", () => import("@/components/blocks/input-otp").then((m) => m.InputOtpBlock)),
  entry(lineChartMeta, "LineChartBlock", () => import("@/components/blocks/line-chart").then((m) => m.LineChartBlock)),
  entry(linkMeta, "LinkBlock", () => import("@/components/blocks/link").then((m) => m.LinkBlock)),
  entry(marqueeMeta, "MarqueeBlock", () => import("@/components/blocks/marquee").then((m) => m.MarqueeBlock)),
  entry(measureMeta, "MeasureBlock", () => import("@/components/blocks/measure").then((m) => m.MeasureBlock)),
  entry(melodyMeta, "MelodyBlock", () => import("@/components/blocks/melody").then((m) => m.MelodyBlock)),
  entry(meterMeta, "MeterBlock", () => import("@/components/blocks/meter").then((m) => m.MeterBlock)),
  entry(navigationMenuMeta, "NavigationMenuBlock", () => import("@/components/blocks/navigation-menu").then((m) => m.NavigationMenuBlock)),
  entry(noteMeta, "NoteBlock", () => import("@/components/blocks/note").then((m) => m.NoteBlock)),
  entry(progressMeta, "ProgressBlock", () => import("@/components/blocks/progress").then((m) => m.ProgressBlock)),
  entry(radialChartMeta, "RadialChartBlock", () => import("@/components/blocks/radial-chart").then((m) => m.RadialChartBlock)),
  entry(radioGroupMeta, "RadioGroupBlock", () => import("@/components/blocks/radio-group").then((m) => m.RadioGroupBlock)),
  entry(readingTrailMeta, "ReadingTrailBlock", () => import("@/components/blocks/reading-trail").then((m) => m.ReadingTrailBlock)),
  entry(reverbMeta, "ReverbBlock", () => import("@/components/blocks/reverb").then((m) => m.ReverbBlock)),
  entry(rowsMeta, "RowsBlock", () => import("@/components/blocks/rows").then((m) => m.RowsBlock)),
  entry(skeletonMeta, "SkeletonBlock", () => import("@/components/blocks/skeleton").then((m) => m.SkeletonBlock)),
  entry(sliderMeta, "SliderBlock", () => import("@/components/blocks/slider").then((m) => m.SliderBlock)),
  entry(spinnerMeta, "SpinnerBlock", () => import("@/components/blocks/spinner").then((m) => m.SpinnerBlock)),
  entry(switchMeta, "SwitchBlock", () => import("@/components/blocks/switch").then((m) => m.SwitchBlock)),
  entry(tabsMeta, "TabsBlock", () => import("@/components/blocks/tabs").then((m) => m.TabsBlock)),
  entry(textRibbonMeta, "TextRibbonBlock", () => import("@/components/blocks/text-ribbon").then((m) => m.TextRibbonBlock)),
  entry(toastMeta, "ToastBlock", () => import("@/components/blocks/toast").then((m) => m.ToastBlock)),
  entry(toggleGroupMeta, "ToggleGroupBlock", () => import("@/components/blocks/toggle-group").then((m) => m.ToggleGroupBlock)),
  entry(wordRelayMeta, "WordRelayBlock", () => import("@/components/blocks/word-relay").then((m) => m.WordRelayBlock)),
];

export const MANIFEST_BY_ID: ReadonlyMap<string, LazyBlockEntry<Record<string, unknown>>> = new Map(
  BLOCK_MANIFEST.map((item) => [item.meta.id, item])
);

export const ALL_BLOCK_METAS = BLOCK_MANIFEST.map((item) => item.meta);

export function getBlockManifest(id: string) {
  return MANIFEST_BY_ID.get(id);
}

export function listBlockMetas(category?: BlockCategory) {
  return category ? ALL_BLOCK_METAS.filter((meta) => meta.category === category) : ALL_BLOCK_METAS;
}
