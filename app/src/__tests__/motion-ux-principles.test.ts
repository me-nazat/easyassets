import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildArcTransition,
  errorShakeVariants,
  MOTION,
  rubberBandOffset,
} from "@/lib/motion";
import { computePanelTransformOrigin } from "@/lib/origin-tracker";
import {
  getVisitFrequencyCount,
  recordVisitFrequency,
  resetVisitFrequencyRegistry,
  shouldSkipEntranceForFrequency,
} from "@/lib/visit-frequency";
import { Button, IconButton } from "@/components/ui/Button";
import { PeakCheckSeal, PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { AppProvider } from "@/contexts/AppContext";
import { SIDEBAR_GROUPS, resolveActiveSidebarHref } from "@/components/layout/AppShell";
import { BLOCK_CATALOGUE } from "@/lib/blocks-registry";
import { Accordion } from "@/components/ui/Accordion";
import { Avatar, AvatarGroup } from "@/components/ui/Avatar";
import { Carousel } from "@/components/ui/Carousel";
import { InputOtp } from "@/components/ui/InputOtp";
import { Marquee } from "@/components/ui/Marquee";
import { Slider } from "@/components/ui/Slider";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

describe("19 UX & Animation Principles Verification", () => {
  it("implements asymptotic rubber-band resistance bounded below maxStretch", () => {
    expect(rubberBandOffset(0, 56)).toBe(0);
    expect(rubberBandOffset(40, 0)).toBe(0);

    const small = rubberBandOffset(12, 56, 0.42);
    const medium = rubberBandOffset(80, 56, 0.42);
    const huge = rubberBandOffset(1000, 56, 0.42);

    expect(small).toBeGreaterThan(0);
    expect(medium).toBeGreaterThan(small);
    expect(huge).toBeGreaterThan(medium);
    expect(huge).toBeLessThanOrEqual(56);

    const neg = rubberBandOffset(-120, 56, 0.42);
    expect(neg).toBeLessThan(0);
    expect(neg).toBeGreaterThan(-56);
  });

  it("computes clamped origin-aware transformOrigin pointing toward trigger coordinates", () => {
    const mockRect = {
      left: 200,
      top: 150,
      width: 400,
      height: 300,
      right: 600,
      bottom: 450,
      x: 200,
      y: 150,
      toJSON: () => ({}),
    } as DOMRect;

    expect(computePanelTransformOrigin(mockRect, null)).toBe("center center");

    const topRightTrigger = computePanelTransformOrigin(mockRect, {
      x: 560,
      y: 170,
      width: 36,
      height: 36,
      timestamp: Date.now(),
    });
    expect(topRightTrigger).toBe("360px 20px");

    const clampedOutlier = computePanelTransformOrigin(mockRect, {
      x: 5000,
      y: -1000,
      width: 20,
      height: 20,
      timestamp: Date.now(),
    });
    expect(clampedOutlier).toBe("540px -105px");
  });

  it("tracks session visit frequency and skips entrance animation cleanly after threshold", () => {
    resetVisitFrequencyRegistry();
    const key = "route:/transactions";

    expect(getVisitFrequencyCount(key)).toBe(0);
    expect(shouldSkipEntranceForFrequency(key, 3)).toBe(false);

    recordVisitFrequency(key);
    expect(shouldSkipEntranceForFrequency(key, 3)).toBe(false);

    recordVisitFrequency(key);
    expect(shouldSkipEntranceForFrequency(key, 3)).toBe(false);

    recordVisitFrequency(key);
    expect(getVisitFrequencyCount(key)).toBe(3);
    expect(shouldSkipEntranceForFrequency(key, 3)).toBe(true);
    expect(shouldSkipEntranceForFrequency(undefined, 3)).toBe(false);

    resetVisitFrequencyRegistry();
    expect(getVisitFrequencyCount(key)).toBe(0);
  });

  it("provides separated X/Y arc timing curves and exaggerated shake keyframes", () => {
    const arc = buildArcTransition(0.24, 0.04) as Record<string, { ease?: unknown; delay?: number }>;
    expect(arc.x).toBeDefined();
    expect(arc.y).toBeDefined();
    expect(arc.x.ease).not.toEqual(arc.y.ease);
    expect(arc.x.delay).toBe(0.04);

    expect(Array.isArray(MOTION.easings.smoothOut)).toBe(true);
    expect(Array.isArray(MOTION.easings.organicInOut)).toBe(true);

    const shake = errorShakeVariants.shake as { x?: number[]; rotate?: number[] };
    expect(Array.isArray(shake.x)).toBe(true);
    expect(Array.isArray(shake.rotate)).toBe(true);
    expect((shake.x ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("renders PeakCheckSeal and PeakCompletionBanner cleanly under SSR when show toggles", () => {
    const sealVisible = renderToStaticMarkup(createElement(PeakCheckSeal, { size: 32, show: true }));
    expect(sealVisible).toContain("<svg");
    const sealHidden = renderToStaticMarkup(createElement(PeakCheckSeal, { size: 32, show: false }));
    expect(sealHidden).toBe("");

    const bannerVisible = renderToStaticMarkup(
      createElement(PeakCompletionBanner, {
        show: true,
        title: "Export complete",
        subtitle: "PDF statement generated.",
      })
    );
    expect(bannerVisible).toContain("Export complete");
    expect(bannerVisible).toContain('role="status"');

    const bannerHidden = renderToStaticMarkup(
      createElement(PeakCompletionBanner, {
        show: false,
        title: "Hidden banner",
      })
    );
    expect(bannerHidden).not.toContain("Hidden banner");
  });

  it("exposes Fitts law hit expansion on IconButton and Peak success state on Button", () => {
    const iconHtml = renderToStaticMarkup(
      createElement(
        IconButton,
        {
          label: "Edit transaction",
          className: "h-8 w-8",
        },
        "E"
      )
    );
    expect(iconHtml).toContain("ea-hit-expand");
    expect(iconHtml).toContain('aria-label="Edit transaction"');

    const btnSuccessHtml = renderToStaticMarkup(
      createElement(
        Button,
        {
          success: true,
          successLabel: "Logged",
        },
        "Save Entry"
      )
    );
    expect(btnSuccessHtml).toContain("Save Entry");
    expect(btnSuccessHtml).toContain("Logged");
  });

  it("preserves single-active sidebar invariants and collapsible secondary groups for Hicks law", () => {
    const coreGroup = SIDEBAR_GROUPS.find((g) => g.groupKey === "nav.core");
    const analyticsGroup = SIDEBAR_GROUPS.find((g) => g.groupKey === "nav.analytics");
    const wealthGroup = SIDEBAR_GROUPS.find((g) => g.groupKey === "nav.wealth");

    expect(coreGroup?.collapsible).toBeFalsy();
    expect(analyticsGroup?.collapsible).toBeFalsy();
    expect(wealthGroup?.collapsible).toBe(true);

    const allHrefs = SIDEBAR_GROUPS.flatMap((g) => g.items.map((item) => item.href));
    for (const href of allHrefs) {
      expect(resolveActiveSidebarHref(href)).toBe(href);
    }

    const readyHtml = renderToStaticMarkup(
      createElement(
        AppProvider,
        null,
        createElement(
          SurfaceState,
          {
            loading: false,
            isEmpty: false,
          } as ComponentProps<typeof SurfaceState>,
          createElement("div", null, "Ledger Ready")
        )
      )
    );
    expect(readyHtml).toContain("Ledger Ready");
  });

  it("renders Block Catalogue registry primitives, SEO routes, and interactive blocks cleanly under SSR", () => {
    expect(BLOCK_CATALOGUE.length).toBeGreaterThanOrEqual(14);
    for (const entry of BLOCK_CATALOGUE) {
      expect(entry.code.trim().length).toBeGreaterThan(0);
      expect(entry.importPath.startsWith("@/components/")).toBe(true);
    }

    const accordionHtml = renderToStaticMarkup(
      createElement(Accordion, {
        defaultOpenId: "a",
        items: [{ id: "a", title: "Live FX", content: "BDT + 9 FX" }],
      })
    );
    expect(accordionHtml).toContain("Live FX");
    expect(accordionHtml).toContain("BDT + 9 FX");

    const sliderHtml = renderToStaticMarkup(
      createElement(Slider, {
        label: "Savings Goal",
        value: 25000,
        min: 0,
        max: 50000,
        onChange: () => {},
        formatValue: (v) => `৳${v}`,
      })
    );
    expect(sliderHtml).toContain("Savings Goal");
    expect(sliderHtml).toContain("৳25000");

    const avatarHtml = renderToStaticMarkup(
      createElement(
        "div",
        null,
        createElement(Avatar, { name: "Tariq Rahman", status: "online" }),
        createElement(AvatarGroup, {
          max: 2,
          people: [{ name: "Tariq Rahman" }, { name: "Nadia Karim" }, { name: "Amina" }],
        })
      )
    );
    expect(avatarHtml).toContain("TR");
    expect(avatarHtml).toContain("+1");

    const otpHtml = renderToStaticMarkup(
      createElement(InputOtp, {
        length: 6,
        value: "123",
        onChange: () => {},
        label: "2FA Code",
      })
    );
    expect(otpHtml).toContain("2FA Code");
    expect(otpHtml).toContain("Digit 6");

    const carouselHtml = renderToStaticMarkup(
      createElement(Carousel, {
        slides: [{ id: "s1", content: createElement("span", null, "Velocity Slide") }],
      })
    );
    expect(carouselHtml).toContain("Velocity Slide");

    const marqueeHtml = renderToStaticMarkup(
      createElement(Marquee, {
        items: [createElement("span", { key: "bdt" }, "BDT ৳")],
      })
    );
    expect(marqueeHtml).toContain("BDT ৳");

    const mapEntries = sitemap();
    expect(mapEntries.some((m) => m.url.endsWith("/blocks"))).toBe(true);
    const robotsCfg = robots();
    expect(robotsCfg.sitemap).toContain("/sitemap.xml");
  });
});
