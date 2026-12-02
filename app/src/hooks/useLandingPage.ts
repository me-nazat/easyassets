"use client";

import { useEffect, useMemo, useState, type FormEvent, type RefObject } from "react";
import { useScroll, useSpring, useTransform } from "framer-motion";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { SPRINGS, useHydrated } from "@/lib/motion";
import { useTactileProps } from "@/components/ui/motion-primitives";

export function useLandingPage({
  proofStripRef,
  headerRef,
}: {
  proofStripRef: RefObject<HTMLElement | null>;
  headerRef: RefObject<HTMLElement | null>;
}) {
  const { user, theme, toggleTheme, locale, setLocale, t } = useApp();
  useHydrated();
  const chipMotion = useTactileProps("chip");
  const iconMotion = useTactileProps("iconButton");

  const { scrollYProgress } = useScroll();
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -72]);

  const { scrollYProgress: proofProgress } = useScroll({
    target: proofStripRef,
    offset: ["start end", "end start"],
  });
  const smoothProofProgress = useSpring(proofProgress, SPRINGS.parallax);
  const stripSlowY = useTransform(smoothProofProgress, [0, 1], [12, -20]);
  const stripFastY = useTransform(smoothProofProgress, [0, 1], [22, -56]);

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
      setDigestError("Enter a valid email address");
      return;
    }
    setDigestError(undefined);
    setDigestSubscribed(true);
    void import("@/components/ui/Toast").then((m) =>
      m.toast.success("Subscribed to EasyAssets release notes")
    );
  }

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    return [
      {
        id: "navigation-menu",
        analyticsId: "landing-nav",
        props: {
          items: [
            { id: "features", label: "Features", href: "#features" },
            { id: "how", label: "How it works", href: "#how-it-works" },
            { id: "tour", label: "Tour", href: "#tour" },
            { id: "pricing", label: "Pricing", href: "#pricing" },
            { id: "numbers", label: "Numbers", href: "#numbers" },
            { id: "blocks", label: "Blocks", href: "/blocks" },
          ],
        },
      },
      {
        id: "text-ribbon",
        analyticsId: "landing-ribbon",
        props: {
          text: t("landing.heroEyebrow"),
          secondaryText: "BDT native (৳) · Zero trackers · WebAuthn passkeys",
          tone: "primary",
        },
      },
      { id: "word-relay", analyticsId: "landing-word-relay" },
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
      { id: "reading-trail", analyticsId: "landing-trail" },
      { id: "marquee", analyticsId: "landing-proof-marquee" },
      { id: "carousel", analyticsId: "landing-spotlight-carousel" },
      { id: "reverb", analyticsId: "landing-reverb-callout" },
      { id: "melody", analyticsId: "landing-cadence-melody" },
      { id: "corners", analyticsId: "landing-privacy-corners" },
      { id: "accordion", analyticsId: "landing-faq-accordion" },
      {
        id: "link",
        analyticsId: "landing-blocks-link",
        props: {
          label: "Explore 41 interactive UI blocks",
          href: "/blocks",
          description: "Inspect live props playground and TSX snippets.",
          variant: "card",
        },
      },
    ];
  }, [t, user]);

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
    stripSlowY,
    stripFastY,
    digestEmail,
    setDigestEmail,
    digestSubscribed,
    digestError,
    setDigestError,
    descriptors,
    handleDigestSubmit,
  };
}
