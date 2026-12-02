"use client";

import { createContext, useContext } from "react";

export interface MotionLabOverrides {
  forceReducedMotion?: boolean;
  forceCoarsePointer?: boolean;
  forceHighFrequency?: boolean;
  disabledPrinciples?: ReadonlySet<string>;
}

const MotionLabContext = createContext<MotionLabOverrides | null>(null);

export const MotionLabProvider = MotionLabContext.Provider;

export function useMotionLabOverrides(): MotionLabOverrides | null {
  return useContext(MotionLabContext);
}
