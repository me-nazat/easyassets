/**
 * Frequency-of-Use Motion Registry ("Frequency of use" UX principle):
 * If users open a route or frequent overlay dozens of times a day, heavy entrance
 * animations turn into friction. We play full choreographed entrances on initial
 * visits, then switch seamlessly to crisp instant presentation on repeat visits
 * within the same session.
 *
 * SSR-safe: the module map starts empty on every fresh server/hydration pass so
 * initial renders never diverge between SSR and client.
 */

const STORAGE_KEY = "easyassets-visit-counts";
const sessionVisitCounts = new Map<string, number>();
let hydratedFromStorage = false;

export function hydrateVisitFrequencyRegistry(): void {
  if (typeof window === "undefined" || hydratedFromStorage) return;
  hydratedFromStorage = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === "object") {
      for (const [key, val] of Object.entries(parsed)) {
        if (typeof val === "number" && Number.isFinite(val) && val > 0) {
          sessionVisitCounts.set(key, Math.max(sessionVisitCounts.get(key) ?? 0, val));
        }
      }
    }
  } catch {
    // Ignore restricted sessionStorage
  }
}

function persistVisitCounts(): void {
  if (typeof window === "undefined") return;
  try {
    const obj: Record<string, number> = {};
    for (const [k, v] of sessionVisitCounts.entries()) {
      obj[k] = v;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

export function getVisitFrequencyCount(key: string): number {
  return sessionVisitCounts.get(key) ?? 0;
}

export function recordVisitFrequency(key: string): number {
  const next = (sessionVisitCounts.get(key) ?? 0) + 1;
  sessionVisitCounts.set(key, next);
  persistVisitCounts();
  return next;
}

/**
 * Returns true when a user has already visited/opened `key` at least `threshold` times
 * in this session (default: skip heavy entrance staggers starting from the 3rd visit).
 */
export function shouldSkipEntranceForFrequency(key: string | undefined, threshold = 2): boolean {
  if (!key) return false;
  return getVisitFrequencyCount(key) >= threshold;
}

export function resetVisitFrequencyRegistry(): void {
  sessionVisitCounts.clear();
  hydratedFromStorage = false;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}
