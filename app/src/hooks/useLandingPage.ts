"use client";

import { useEffect, useMemo, useState, type FormEvent, type RefObject } from "react";
import { useScroll, useTransform } from "framer-motion";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { useHydrated } from "@/lib/motion";
import { useTactileProps } from "@/components/ui/motion-primitives";

export function useLandingPage({
  headerRef,
}: {
  proofStripRef?: RefObject<HTMLElement | null>;
  headerRef: RefObject<HTMLElement | null>;
}) {
  const { user, theme, toggleTheme, locale, setLocale, t } = useApp();
  useHydrated();
  const chipMotion = useTactileProps("chip");
  const iconMotion = useTactileProps("iconButton");

  const { scrollYProgress } = useScroll();
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -64]);

  const [digestEmail, setDigestEmail] = useState("");
  const [digestSubscribed, setDigestSubscribed] = useState(false);
  const [digestError, setDigestError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncScroll = () => {
      const hdr = headerRef.current;
      if (!hdr) return;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      hdr.dataset.scrolled = y > 24 ? "true" : "false";
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, [headerRef]);

  function handleDigestSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = digestEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setDigestError(t("landing.footerInvalidEmail"));
      return;
    }
    setDigestError(undefined);
    setDigestSubscribed(true);
    void import("@/components/ui/Toast").then((m) =>
      m.toast.success(t("landing.footerSubscribedToast"))
    );
  }

  const navItems = useMemo(
    () => [
      { id: "story", label: t("landing.storyEyebrow"), href: "#story" },
      { id: "features", label: t("landing.navCapabilities"), href: "#features" },
      { id: "how", label: t("landing.navNumbers"), href: "#how-it-works" },
      { id: "pricing", label: t("landing.navPricing"), href: "#pricing" },
      { id: "numbers", label: t("landing.navScale"), href: "#numbers" },
    ],
    [t]
  );

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    return [
      {
        id: "navigation-menu",
        analyticsId: "landing-nav",
        props: { items: navItems },
      },
      {
        id: "button",
        analyticsId: "landing-hero-cta",
        props: {
          label: user ? t("landing.heroPrimaryAuthCta") : t("landing.heroPrimaryCta"),
          variant: "primary",
          size: "lg",
          sheen: true,
        },
      },
      {
        id: "badge",
        analyticsId: "landing-hero-badge",
        props: { label: t("landing.heroEyebrow"), tone: "primary", dot: true },
      },
      { id: "marquee", analyticsId: "landing-proof-marquee" },
      { id: "carousel", analyticsId: "landing-spotlight-carousel" },
      { id: "accordion", analyticsId: "landing-faq-accordion" },
      {
        id: "link",
        analyticsId: "landing-blocks-link",
        props: {
          label: t("landing.blocksLinkLabel"),
          href: "/blocks",
          description: t("landing.blocksLinkDescription"),
          variant: "card",
        },
      },
    ];
  }, [navItems, t, user]);

  return {
    user,
    theme,
    toggleTheme,
    locale,
    setLocale,
    t,
    chipMotion,
    iconMotion,
    auroraY,
    digestEmail,
    setDigestEmail,
    digestSubscribed,
    digestError,
    setDigestError,
    navItems,
    descriptors,
    handleDigestSubmit,
  };
}
