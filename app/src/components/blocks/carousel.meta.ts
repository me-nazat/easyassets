import type { BlockMeta } from "@/blocks/types";
import type { CarouselBlockProps } from "./carousel";

const DEFAULT_SLIDES = [
  {
    id: "liquidity",
    eyebrow: "Liquidity Checkpoint",
    title: "Emergency Reserve at 5.2 Months",
    subtitle: "City Bank Savings + iFarmer Reserve beat your 4-month Dhaka baseline.",
    metric: "৳3,12,000",
  },
  {
    id: "dining",
    eyebrow: "Pace Insight",
    title: "Dining Out Under Cap",
    subtitle: "Weekend cafes & Pathao Food down 14% versus October average.",
    metric: "৳9,200",
  },
  {
    id: "tour",
    eyebrow: "Shared Tour Pool",
    title: "Sylhet Tea Estate Group Split",
    subtitle: "4 members settled via bKash; ৳1,850 net balance remains due.",
    metric: "৳24,600",
  },
];

export const carouselMeta: BlockMeta<CarouselBlockProps> = {
  id: "carousel",
  name: "Carousel",
  category: "layout",
  summary: "Spring-animated multi-slide showcase deck with dot indicators and arrow controls.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["carousel", "slider", "deck", "slides", "stories", "highlights"],
  props: [
    { kind: "json", name: "slides", default: DEFAULT_SLIDES, label: "Slides JSON" },
  ],
  defaultProps: {
    slides: DEFAULT_SLIDES,
  },
  example: {
    slides: DEFAULT_SLIDES,
  },
};
