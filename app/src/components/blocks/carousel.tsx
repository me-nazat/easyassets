"use client";

import type { ReactNode } from "react";
import { Carousel } from "@/components/ui/Carousel";

export interface CarouselSlideData {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  metric: string;
}

export interface CarouselBlockProps {
  slides?: ReadonlyArray<CarouselSlideData>;
  customSlides?: ReadonlyArray<{ id: string; content: ReactNode }>;
  className?: string;
}

const DEFAULT_SLIDES: CarouselSlideData[] = [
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

export function CarouselBlock({
  slides = DEFAULT_SLIDES,
  customSlides,
  className,
}: CarouselBlockProps) {
  const renderedSlides =
    customSlides ??
    slides.map((slide) => ({
      id: slide.id,
      content: (
        <div className="ea-surface rounded-[var(--ea-radius-lg)] p-6 flex flex-col justify-between gap-4 min-h-40">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[length:var(--text-caption)] font-bold uppercase tracking-widest text-[var(--ea-primary-text)]">
                {slide.eyebrow}
              </p>
              <h3 className="font-heading text-lg font-bold text-[var(--ea-ink)]">
                {slide.title}
              </h3>
            </div>
            <span className="shrink-0 font-mono text-lg font-bold text-[var(--ea-emerald-text)]">
              {slide.metric}
            </span>
          </div>
          <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed">
            {slide.subtitle}
          </p>
        </div>
      ),
    }));

  return <Carousel slides={renderedSlides} className={className} />;
}
