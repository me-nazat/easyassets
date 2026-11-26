"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { apiFetch } from "@/lib/client-api";
import { FALLBACK_USD_RATES } from "@/lib/currency";
import { MOTION } from "@/lib/motion";
import type { PublicUser } from "@/lib/types";
import enDict from "@/locales/en.json";
import bnDict from "@/locales/bn.json";

type ThemeMode = "dark" | "light";
type LocaleCode = "en" | "bn";

export interface ThemeRevealOrigin {
  clientX?: number;
  clientY?: number;
}

const DICTS: Record<LocaleCode, Record<string, unknown>> = {
  en: enDict,
  bn: bnDict,
};

function resolveDictKey(dict: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let curr: unknown = dict;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in curr) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof curr === "string" ? curr : path;
}

export interface AppContextValue {
  user: PublicUser | null;
  loadingUser: boolean;
  guestMode: boolean;
  theme: ThemeMode;
  currency: string;
  locale: LocaleCode;
  privacyMode: boolean;
  rates: Record<string, number>;
  setTheme: (next: ThemeMode, origin?: ThemeRevealOrigin) => void;
  toggleTheme: (origin?: ThemeRevealOrigin) => void;
  setCurrency: (next: string) => void;
  setLocale: (next: LocaleCode) => void;
  setPrivacyMode: (next: boolean) => void;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  t: (key: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = "easyassets-theme";
const GUEST_STORAGE_KEY = "easyassets-guest";

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [currency, setCurrencyState] = useState("BDT");
  const [locale, setLocaleState] = useState<LocaleCode>("en");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_USD_RATES);

  const writeThemeClass = useCallback((next: ThemeMode) => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    if (next === "dark") html.classList.add("dark");
    else html.classList.remove("dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const applyThemeDom = useCallback(
    (next: ThemeMode) => {
      if (typeof document === "undefined") return;
      const html = document.documentElement;
      html.classList.add("ea-theme-fade");
      writeThemeClass(next);
      window.setTimeout(() => html.classList.remove("ea-theme-fade"), 300);
    },
    [writeThemeClass]
  );

  const setTheme = useCallback(
    (next: ThemeMode, origin?: ThemeRevealOrigin) => {
      if (typeof document === "undefined") {
        setThemeState(next);
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (docWithVt.startViewTransition && !reduced) {
        const x =
          typeof origin?.clientX === "number" && origin.clientX > 0
            ? origin.clientX
            : window.innerWidth - 40;
        const y =
          typeof origin?.clientY === "number" && origin.clientY > 0
            ? origin.clientY
            : 32;
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        try {
          const transition = docWithVt.startViewTransition(() => {
            flushSync(() => {
              setThemeState(next);
            });
            writeThemeClass(next);
          });

          transition.ready
            .then(() => {
              document.documentElement.animate(
                {
                  clipPath: [
                    `circle(0px at ${x}px ${y}px)`,
                    `circle(${maxRadius}px at ${x}px ${y}px)`,
                  ],
                },
                {
                  duration: MOTION.durationsMs.large,
                  easing: "cubic-bezier(0.2, 0, 0, 1)",
                  pseudoElement: "::view-transition-new(root)",
                }
              );
            })
            .catch(() => {});
          return;
        } catch {
          // Fall through cleanly to class crossfade
        }
      }

      setThemeState(next);
      applyThemeDom(next);
    },
    [applyThemeDom, writeThemeClass]
  );

  const toggleTheme = useCallback(
    (origin?: ThemeRevealOrigin) => {
      setTheme(theme === "dark" ? "light" : "dark", origin);
    },
    [theme, setTheme]
  );

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: PublicUser | null }>("/api/auth/me", {}, false);
      setUser(data.user);
      if (data.user) {
        setGuestMode(false);
        setCurrencyState(data.user.currency || "BDT");
        setLocaleState(data.user.locale || "en");
        setPrivacyMode(Boolean(data.user.privacyMode));
        try {
          localStorage.removeItem(GUEST_STORAGE_KEY);
        } catch {
          // Ignore
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const isDark = document.documentElement.classList.contains("dark");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setThemeState(isDark ? "dark" : "light");
      try {
        if (localStorage.getItem(GUEST_STORAGE_KEY) === "1") {
          setGuestMode(true);
        }
      } catch {
        // Ignore
      }
    }
    refreshUser();
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d: { ok?: boolean; data?: { rates?: Record<string, number> } }) => {
        if (d.ok && d.data?.rates) setRates(d.data.rates);
      })
      .catch(() => {});
  }, [refreshUser]);

  const setCurrency = useCallback(
    (next: string) => {
      setCurrencyState(next);
      if (user) {
        apiFetch("/api/settings", {
          method: "PATCH",
          body: JSON.stringify({ currency: next }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const setLocale = useCallback(
    (next: LocaleCode) => {
      setLocaleState(next);
      if (user) {
        apiFetch("/api/settings", {
          method: "PATCH",
          body: JSON.stringify({ locale: next }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const enterGuestMode = useCallback(() => {
    setGuestMode(true);
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, "1");
    } catch {
      // Ignore
    }
  }, []);

  const exitGuestMode = useCallback(() => {
    setGuestMode(false);
    try {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const signOut = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" }, false).catch(() => {});
    setUser(null);
    exitGuestMode();
  }, [exitGuestMode]);

  const t = useCallback(
    (key: string) => resolveDictKey(DICTS[locale], key),
    [locale]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      loadingUser,
      guestMode,
      theme,
      currency,
      locale,
      privacyMode,
      rates,
      setTheme,
      toggleTheme,
      setCurrency,
      setLocale,
      setPrivacyMode,
      enterGuestMode,
      exitGuestMode,
      refreshUser,
      signOut,
      t,
    }),
    [
      user,
      loadingUser,
      guestMode,
      theme,
      currency,
      locale,
      privacyMode,
      rates,
      setTheme,
      toggleTheme,
      setCurrency,
      setLocale,
      enterGuestMode,
      exitGuestMode,
      refreshUser,
      signOut,
      t,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
