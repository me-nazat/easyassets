import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { CalendarBlockProps } from "./calendar";

export const calendarMeta: BlockMeta<CalendarBlockProps> = {
  id: "calendar",
  name: "Calendar",
  category: "form",
  summary: "Statement period date-range picker paired with an interactive cash-activity day matrix.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["calendar", "date", "range", "schedule", "statement", "month"],
  props: [
    { kind: "string", name: "title", default: en.blocks.calendarLabel, label: "Title" },
    {
      kind: "json",
      name: "defaultRange",
      default: { start: "2026-12-01", end: "2026-12-31" },
      label: "Date range JSON",
    },
    {
      kind: "json",
      name: "activeDays",
      default: [1, 2, 4, 7, 10, 14, 18, 22, 27],
      label: "Active day numbers JSON",
    },
  ],
  defaultProps: {
    title: en.blocks.calendarLabel,
    defaultRange: { start: "2026-12-01", end: "2026-12-31" },
    activeDays: [1, 2, 4, 7, 10, 14, 18, 22, 27],
  },
  example: {
    title: "Q4 Reconciliation Window",
    defaultRange: { start: "2026-10-01", end: "2026-12-31" },
    activeDays: [1, 5, 10, 15, 20, 25],
  },
};
