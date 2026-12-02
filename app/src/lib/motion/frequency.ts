"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "ea:motion-frequency-v1";
const OVERRIDE_KEY = "ea:motion-force-high-freq";
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const DEFAULT_FREQUENCY_THRESHOLD = 20;

interface FrequencyStore {
  [actionId: string]: number[];
}

const memoryCache: FrequencyStore = {};
let memoryOverride = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function pruneTimestamps(list: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  return list.filter((ts) => Number.isFinite(ts) && ts >= cutoff);
}

function readStore(): FrequencyStore {
  if (typeof window === "undefined") return memoryCache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryCache;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return memoryCache;
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        const clean = pruneTimestamps(
          v.filter((n): n is number => typeof n === "number"),
          now
        );
        memoryCache[k] = clean;
      }
    }
  } catch {
    // Ignore storage access failures in private/sandbox contexts
  }
  return memoryCache;
}

function writeStore(store: FrequencyStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Records an execution of `actionId` and returns the pruned 7-day execution count.
 * Safe to invoke from event handlers and effects (never alters SSR markup).
 */
export function registerFrequency(actionId: string): number {
  const now = Date.now();
  const store = readStore();
  const nextList = pruneTimestamps([...(store[actionId] ?? []), now], now);
  store[actionId] = nextList;
  writeStore(store);
  notifyListeners();
  return nextList.length;
}

/**
 * Reads the 7-day execution count for `actionId` from memory/localStorage on client,
 * returning 0 safely when window is unavailable.
 */
export function getFrequency(actionId: string): number {
  if (getForceHighFrequencyOverride()) return DEFAULT_FREQUENCY_THRESHOLD;
  const now = Date.now();
  const store = readStore();
  const pruned = pruneTimestamps(store[actionId] ?? [], now);
  store[actionId] = pruned;
  return pruned.length;
}

export function getForceHighFrequencyOverride(): boolean {
  if (typeof window === "undefined") return memoryOverride;
  try {
    return window.localStorage.getItem(OVERRIDE_KEY) === "1" || memoryOverride;
  } catch {
    return memoryOverride;
  }
}

export function setForceHighFrequencyOverride(active: boolean): void {
  memoryOverride = active;
  if (typeof window !== "undefined") {
    try {
      if (active) window.localStorage.setItem(OVERRIDE_KEY, "1");
      else window.localStorage.removeItem(OVERRIDE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  notifyListeners();
}

export function resetFrequency(actionId?: string): void {
  if (actionId) {
    delete memoryCache[actionId];
  } else {
    for (const k of Object.keys(memoryCache)) delete memoryCache[k];
  }
  if (typeof window !== "undefined") {
    try {
      if (actionId) {
        const store = readStore();
        delete store[actionId];
        writeStore(store);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
  notifyListeners();
}

/**
 * SSR-safe hook returning `{ count, isHighFrequency }` hydrated cleanly inside useEffect
 * so server HTML and initial client render never diverge.
 */
export function useActionFrequency(
  actionId: string | undefined,
  threshold = DEFAULT_FREQUENCY_THRESHOLD
): { count: number; isHighFrequency: boolean } {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!actionId) return;
    const sync = () => {
      setCount(getFrequency(actionId));
    };
    sync();
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, [actionId]);

  return {
    count,
    isHighFrequency: Boolean(actionId) && count >= threshold,
  };
}
