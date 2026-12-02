"use client";

/**
 * Tracks the most recent interactive trigger element / pointer coordinates so
 * modals, popovers, sheets, and menus can originate directly from the tapped control
 * ("Origin awareness") instead of popping generically from screen center.
 */

export interface InteractionOrigin {
  x: number;
  y: number;
  width: number;
  height: number;
  timestamp: number;
}

let lastOrigin: InteractionOrigin | null = null;
let installed = false;

function captureElementOrigin(el: Element | null, fallbackX?: number, fallbackY?: number) {
  if (typeof window === "undefined") return;
  const interactive = el?.closest?.(
    'button, a, [role="button"], [role="menuitem"], [role="tab"], [role="radio"], [data-origin-trigger="true"]'
  );
  const target = interactive ?? (el instanceof HTMLElement ? el : null);
  if (target) {
    const rect = target.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      lastOrigin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height,
        timestamp: Date.now(),
      };
      return;
    }
  }
  if (typeof fallbackX === "number" && typeof fallbackY === "number" && (fallbackX > 0 || fallbackY > 0)) {
    lastOrigin = {
      x: fallbackX,
      y: fallbackY,
      width: 32,
      height: 32,
      timestamp: Date.now(),
    };
  }
}

export function installOriginTracker(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  window.addEventListener(
    "pointerdown",
    (e: PointerEvent) => {
      captureElementOrigin(e.target instanceof Element ? e.target : null, e.clientX, e.clientY);
    },
    { capture: true, passive: true }
  );

  window.addEventListener(
    "keydown",
    (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        captureElementOrigin(document.activeElement);
      }
    },
    { capture: true, passive: true }
  );
}

/**
 * Manually record a trigger element as the animation origin (useful for programmatic opens).
 */
export function recordInteractionOrigin(el: HTMLElement | null | undefined): void {
  if (!el || typeof window === "undefined") return;
  captureElementOrigin(el);
}

/**
 * Returns the latest interaction origin if captured recently (default <= 1500ms).
 * Falls back to `document.activeElement` if available.
 */
export function getRecentInteractionOrigin(maxAgeMs = 1500): InteractionOrigin | null {
  if (typeof window === "undefined") return null;
  if (lastOrigin && Date.now() - lastOrigin.timestamp <= maxAgeMs) {
    return lastOrigin;
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body) {
    const rect = active.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height,
        timestamp: Date.now(),
      };
    }
  }
  return null;
}

/**
 * Computes a CSS `transform-origin` string relative to `panelRect` pointing toward the
 * triggering control, clamped cleanly so scale transforms stay smooth and predictable.
 */
export function computePanelTransformOrigin(
  panelRect: DOMRect,
  origin: InteractionOrigin | null,
  fallback = "center center"
): string {
  if (!origin || panelRect.width <= 0 || panelRect.height <= 0) {
    return fallback;
  }
  const relX = origin.x - panelRect.left;
  const relY = origin.y - panelRect.top;
  const clampedX = Math.max(-panelRect.width * 0.35, Math.min(panelRect.width * 1.35, relX));
  const clampedY = Math.max(-panelRect.height * 0.35, Math.min(panelRect.height * 1.35, relY));
  return `${Math.round(clampedX)}px ${Math.round(clampedY)}px`;
}
