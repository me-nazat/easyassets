"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export interface ChartHoverSyncState {
  activeIndex: number | null;
  activeLabel: string | null;
  sourceId: string | null;
}

interface ChartSyncContextValue {
  syncState: ChartHoverSyncState;
  setHover: (next: ChartHoverSyncState) => void;
  clearHover: (sourceId?: string) => void;
}

const DEFAULT_STATE: ChartHoverSyncState = {
  activeIndex: null,
  activeLabel: null,
  sourceId: null,
};

const ChartSyncContext = createContext<ChartSyncContextValue>({
  syncState: DEFAULT_STATE,
  setHover: () => {},
  clearHover: () => {},
});

/**
 * Coordinates hovered period index/label across sibling charts (e.g. Spending Trends
 * and Monthly Cash Flow on `/dashboard`) so vertical crosshairs and point highlights stay locked.
 */
export function ChartSyncProvider({ children }: { children: ReactNode }) {
  const [syncState, setSyncState] = useState<ChartHoverSyncState>(DEFAULT_STATE);

  const setHover = useCallback((next: ChartHoverSyncState) => {
    setSyncState((prev) => {
      if (
        prev.activeIndex === next.activeIndex &&
        prev.activeLabel === next.activeLabel &&
        prev.sourceId === next.sourceId
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const clearHover = useCallback((sourceId?: string) => {
    setSyncState((prev) => {
      if (sourceId && prev.sourceId !== sourceId) return prev;
      if (prev.activeIndex === null && prev.activeLabel === null) return prev;
      return DEFAULT_STATE;
    });
  }, []);

  return (
    <ChartSyncContext.Provider value={{ syncState, setHover, clearHover }}>
      {children}
    </ChartSyncContext.Provider>
  );
}

export function useChartSync() {
  return useContext(ChartSyncContext);
}
