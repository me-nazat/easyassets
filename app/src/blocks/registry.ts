import type { ComponentType } from "react";
import { BLOCK_CATEGORIES, type Block, type BlockCategory, type BlockMeta } from "./types";

import { AccordionBlock } from "@/components/blocks/accordion";
import { accordionMeta } from "@/components/blocks/accordion.meta";
import { AvatarBlock } from "@/components/blocks/avatar";
import { avatarMeta } from "@/components/blocks/avatar.meta";
import { BadgeBlock } from "@/components/blocks/badge";
import { badgeMeta } from "@/components/blocks/badge.meta";
import { ButtonBlock } from "@/components/blocks/button";
import { buttonMeta } from "@/components/blocks/button.meta";
import { CalendarBlock } from "@/components/blocks/calendar";
import { calendarMeta } from "@/components/blocks/calendar.meta";
import { CarouselBlock } from "@/components/blocks/carousel";
import { carouselMeta } from "@/components/blocks/carousel.meta";
import { ChartAreaGradientBlock } from "@/components/blocks/chart-area-gradient";
import { chartAreaGradientMeta } from "@/components/blocks/chart-area-gradient.meta";
import { ChartBarActiveBlock } from "@/components/blocks/chart-bar-active";
import { chartBarActiveMeta } from "@/components/blocks/chart-bar-active.meta";
import { ChartRadarDotsBlock } from "@/components/blocks/chart-radar-dots";
import { chartRadarDotsMeta } from "@/components/blocks/chart-radar-dots.meta";
import { ChartRadialTextBlock } from "@/components/blocks/chart-radial-text";
import { chartRadialTextMeta } from "@/components/blocks/chart-radial-text.meta";
import { CornersBlock } from "@/components/blocks/corners";
import { cornersMeta } from "@/components/blocks/corners.meta";
import { FigureBlock } from "@/components/blocks/figure";
import { figureMeta } from "@/components/blocks/figure.meta";
import { FractionBlock } from "@/components/blocks/fraction";
import { fractionMeta } from "@/components/blocks/fraction.meta";
import { GatherBlock } from "@/components/blocks/gather";
import { gatherMeta } from "@/components/blocks/gather.meta";
import { GridBlock } from "@/components/blocks/grid";
import { gridMeta } from "@/components/blocks/grid.meta";
import { HoverCardBlock } from "@/components/blocks/hover-card";
import { hoverCardMeta } from "@/components/blocks/hover-card.meta";
import { InputGroupBlock } from "@/components/blocks/input-group";
import { inputGroupMeta } from "@/components/blocks/input-group.meta";
import { InputOtpBlock } from "@/components/blocks/input-otp";
import { inputOtpMeta } from "@/components/blocks/input-otp.meta";
import { LineChartBlock } from "@/components/blocks/line-chart";
import { lineChartMeta } from "@/components/blocks/line-chart.meta";
import { LinkBlock } from "@/components/blocks/link";
import { linkMeta } from "@/components/blocks/link.meta";
import { MarqueeBlock } from "@/components/blocks/marquee";
import { marqueeMeta } from "@/components/blocks/marquee.meta";
import { MeasureBlock } from "@/components/blocks/measure";
import { measureMeta } from "@/components/blocks/measure.meta";
import { MelodyBlock } from "@/components/blocks/melody";
import { melodyMeta } from "@/components/blocks/melody.meta";
import { MeterBlock } from "@/components/blocks/meter";
import { meterMeta } from "@/components/blocks/meter.meta";
import { NavigationMenuBlock } from "@/components/blocks/navigation-menu";
import { navigationMenuMeta } from "@/components/blocks/navigation-menu.meta";
import { NoteBlock } from "@/components/blocks/note";
import { noteMeta } from "@/components/blocks/note.meta";
import { ProgressBlock } from "@/components/blocks/progress";
import { progressMeta } from "@/components/blocks/progress.meta";
import { RadialChartBlock } from "@/components/blocks/radial-chart";
import { radialChartMeta } from "@/components/blocks/radial-chart.meta";
import { RadioGroupBlock } from "@/components/blocks/radio-group";
import { radioGroupMeta } from "@/components/blocks/radio-group.meta";
import { ReadingTrailBlock } from "@/components/blocks/reading-trail";
import { readingTrailMeta } from "@/components/blocks/reading-trail.meta";
import { ReverbBlock } from "@/components/blocks/reverb";
import { reverbMeta } from "@/components/blocks/reverb.meta";
import { RowsBlock } from "@/components/blocks/rows";
import { rowsMeta } from "@/components/blocks/rows.meta";
import { SkeletonBlock } from "@/components/blocks/skeleton";
import { skeletonMeta } from "@/components/blocks/skeleton.meta";
import { SliderBlock } from "@/components/blocks/slider";
import { sliderMeta } from "@/components/blocks/slider.meta";
import { SpinnerBlock } from "@/components/blocks/spinner";
import { spinnerMeta } from "@/components/blocks/spinner.meta";
import { SwitchBlock } from "@/components/blocks/switch";
import { switchMeta } from "@/components/blocks/switch.meta";
import { TabsBlock } from "@/components/blocks/tabs";
import { tabsMeta } from "@/components/blocks/tabs.meta";
import { TextRibbonBlock } from "@/components/blocks/text-ribbon";
import { textRibbonMeta } from "@/components/blocks/text-ribbon.meta";
import { ToastBlock } from "@/components/blocks/toast";
import { toastMeta } from "@/components/blocks/toast.meta";
import { ToggleGroupBlock } from "@/components/blocks/toggle-group";
import { toggleGroupMeta } from "@/components/blocks/toggle-group.meta";
import { WordRelayBlock } from "@/components/blocks/word-relay";
import { wordRelayMeta } from "@/components/blocks/word-relay.meta";

function reg<P>(meta: BlockMeta<P>, Component: ComponentType<P>): Block<Record<string, unknown>> {
  return {
    meta: meta as BlockMeta<Record<string, unknown>>,
    Component: Component as ComponentType<Record<string, unknown>>,
  };
}

export const BLOCKS: Block<Record<string, unknown>>[] = [
  reg(accordionMeta, AccordionBlock),
  reg(avatarMeta, AvatarBlock),
  reg(badgeMeta, BadgeBlock),
  reg(buttonMeta, ButtonBlock),
  reg(calendarMeta, CalendarBlock),
  reg(carouselMeta, CarouselBlock),
  reg(chartAreaGradientMeta, ChartAreaGradientBlock),
  reg(chartBarActiveMeta, ChartBarActiveBlock),
  reg(chartRadarDotsMeta, ChartRadarDotsBlock),
  reg(chartRadialTextMeta, ChartRadialTextBlock),
  reg(cornersMeta, CornersBlock),
  reg(figureMeta, FigureBlock),
  reg(fractionMeta, FractionBlock),
  reg(gatherMeta, GatherBlock),
  reg(gridMeta, GridBlock),
  reg(hoverCardMeta, HoverCardBlock),
  reg(inputGroupMeta, InputGroupBlock),
  reg(inputOtpMeta, InputOtpBlock),
  reg(lineChartMeta, LineChartBlock),
  reg(linkMeta, LinkBlock),
  reg(marqueeMeta, MarqueeBlock),
  reg(measureMeta, MeasureBlock),
  reg(melodyMeta, MelodyBlock),
  reg(meterMeta, MeterBlock),
  reg(navigationMenuMeta, NavigationMenuBlock),
  reg(noteMeta, NoteBlock),
  reg(progressMeta, ProgressBlock),
  reg(radialChartMeta, RadialChartBlock),
  reg(radioGroupMeta, RadioGroupBlock),
  reg(readingTrailMeta, ReadingTrailBlock),
  reg(reverbMeta, ReverbBlock),
  reg(rowsMeta, RowsBlock),
  reg(skeletonMeta, SkeletonBlock),
  reg(sliderMeta, SliderBlock),
  reg(spinnerMeta, SpinnerBlock),
  reg(switchMeta, SwitchBlock),
  reg(tabsMeta, TabsBlock),
  reg(textRibbonMeta, TextRibbonBlock),
  reg(toastMeta, ToastBlock),
  reg(toggleGroupMeta, ToggleGroupBlock),
  reg(wordRelayMeta, WordRelayBlock),
];

export const BLOCK_BY_ID: ReadonlyMap<string, Block<Record<string, unknown>>> = new Map(
  BLOCKS.map((b) => [b.meta.id, b])
);

export function getBlock(id: string) {
  return BLOCK_BY_ID.get(id);
}

export function listBlocks(category?: BlockCategory) {
  return category ? BLOCKS.filter((b) => b.meta.category === category) : BLOCKS;
}

export { BLOCK_CATEGORIES };
export type { Block, BlockMeta, BlockCategory, BlockStatus, PropSpec } from "./types";
