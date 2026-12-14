"use client";

import { useEffect, useState } from "react";

/**
 * Tracks the section currently occupying the reading band and returns its hash.
 * Used by the marketing header to move one shared active pill.
 *
 * Sections can mount after this hook runs (the pricing band is dynamically
 * imported), so the registered set is refreshed whenever the document changes.
 */
export function useActiveSection(ids: ReadonlyArray<string>) {
  const [activeHref, setActiveHref] = useState("");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const ratios = new Map<string, number>();
    const observed = new Map<string, Element>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let bestId = "";
        let bestRatio = 0;
        for (const [id, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) setActiveHref(`#${bestId}`);
      },
      { rootMargin: "-32% 0px -52% 0px", threshold: [0, 0.15, 0.35, 0.6, 0.85] }
    );

    const registerSections = () => {
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node || observed.get(id) === node) continue;
        const previous = observed.get(id);
        if (previous) observer.unobserve(previous);
        observed.set(id, node);
        observer.observe(node);
      }
    };

    registerSections();
    const mutationObserver = new MutationObserver(registerSections);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      observer.disconnect();
    };
  }, [ids]);

  return activeHref;
}
