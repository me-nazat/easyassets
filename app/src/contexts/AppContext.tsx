"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { apiFetch } from "@/lib/client-api";
import { FALLBACK_USD_RATES } from "@/lib/currency";
import { MOTION, type MotionPreference } from "@/lib/motion";
import type { PublicUser } from "@/lib/types";
import enDict from "@/locales/en.json";

type ThemeMode = "dark" | "light";
type LocaleCode = "en" | "bn";

export interface ThemeRevealOrigin {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
}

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
  motionPreference: MotionPreference;
  motionHasOverride: boolean;
  motionConfigMode: "user" | "always" | "never";
  rates: Record<string, number>;
  setTheme: (next: ThemeMode, origin?: ThemeRevealOrigin) => void;
  toggleTheme: (origin?: ThemeRevealOrigin) => void;
  setCurrency: (next: string) => void;
  setLocale: (next: LocaleCode) => void;
  setPrivacyMode: (next: boolean) => void;
  setMotionPreference: (next: MotionPreference) => void;
  resetMotionPreference: () => void;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  t: (key: string) => string;
}

export type AppCoreContextValue = Omit<AppContextValue, "theme">;

export interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode, origin?: ThemeRevealOrigin) => void;
  toggleTheme: (origin?: ThemeRevealOrigin) => void;
}

const AppCoreContext = createContext<AppCoreContextValue | null>(null);
const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_STORAGE_KEY = "easyassets-theme";
const LOCALE_STORAGE_KEY = "easyassets-locale";
const GUEST_STORAGE_KEY = "easyassets-guest";
const MOTION_STORAGE_KEY = "easyassets-motion";

function isMotionPreference(val: string | null | undefined): val is MotionPreference {
  return val === "full" || val === "reduced" || val === "off";
}

function getMotionUserStorageKey(userId: string | number): string {
  return `${MOTION_STORAGE_KEY}:user:${userId}`;
}

function getOsDefaultMotion(): MotionPreference {
  if (typeof window === "undefined") return "full";
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full";
}

function writeMotionDom(
  mode: MotionPreference,
  options?: { persistGlobal?: boolean; userId?: string | number | null }
) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.motion = mode;
  try {
    if (options?.persistGlobal) {
      localStorage.setItem(MOTION_STORAGE_KEY, mode);
      document.cookie = `ea-motion=${mode}; path=/; max-age=31536000; SameSite=Lax`;
    }
    if (options?.userId !== undefined && options?.userId !== null) {
      localStorage.setItem(getMotionUserStorageKey(options.userId), mode);
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const themeRef = useRef<ThemeMode>("dark");
  const fadeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);
  const [currency, setCurrencyState] = useState("BDT");
  const [locale, setLocaleState] = useState<LocaleCode>("en");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [motionPreference, setMotionPreferenceState] = useState<MotionPreference>("full");
  const [motionHasOverride, setMotionHasOverride] = useState(false);
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_USD_RATES);
  const [bnDictState, setBnDictState] = useState<Record<string, unknown> | null>(null);

  const writeThemeClass = useCallback((next: ThemeMode) => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    if (next === "dark") html.classList.add("dark");
    else html.classList.remove("dark");
    html.dataset.theme = next;
    html.style.colorScheme = next;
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
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      if (motionPreference !== "off") {
        html.classList.add("ea-theme-fade");
        fadeTimerRef.current = window.setTimeout(() => {
          html.classList.remove("ea-theme-fade");
          fadeTimerRef.current = null;
        }, 250);
      }
      writeThemeClass(next);
    },
    [motionPreference, writeThemeClass]
  );

  const setTheme = useCallback(
    (next: ThemeMode, origin?: ThemeRevealOrigin) => {
      if (typeof document === "undefined") {
        setThemeState(next);
        return;
      }
      const prefersReducedOs =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const motionAllowed = motionPreference === "full" && (motionHasOverride || !prefersReducedOs);
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (docWithVt.startViewTransition && motionAllowed) {
        let x = window.innerWidth - 40;
        let y = 32;
        if (
          typeof origin?.clientX === "number" &&
          typeof origin?.clientY === "number" &&
          (origin.clientX > 0 || origin.clientY > 0)
        ) {
          x = origin.clientX;
          y = origin.clientY;
        } else {
          const originEl =
            origin?.currentTarget instanceof HTMLElement
              ? origin.currentTarget
              : (document.querySelector('[data-theme-toggle-trigger="true"]') as HTMLElement | null);
          if (originEl) {
            const rect = originEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              x = rect.left + rect.width / 2;
              y = rect.top + rect.height / 2;
            }
          }
        }
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        try {
          themeRef.current = next;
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
                  duration: MOTION.durationsMs.themeReveal,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  pseudoElement: "::view-transition-new(root)",
                }
              );
            })
            .catch(() => { });
          return;
        } catch {
          // Fall through cleanly to class crossfade
        }
      }

      setThemeState(next);
      applyThemeDom(next);
    },
    [applyThemeDom, motionHasOverride, motionPreference, writeThemeClass]
  );

  const toggleTheme = useCallback(
    (origin?: ThemeRevealOrigin) => {
      setTheme(themeRef.current === "dark" ? "light" : "dark", origin);
    },
    [setTheme]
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
          const userSaved = localStorage.getItem(getMotionUserStorageKey(data.user.id));
          if (isMotionPreference(userSaved)) {
            setMotionPreferenceState(userSaved);
            setMotionHasOverride(true);
            writeMotionDom(userSaved, { persistGlobal: true });
          }
        } catch {
          // Ignore
        }
      } else {
        try {
          const savedGlobal = localStorage.getItem(MOTION_STORAGE_KEY);
          if (isMotionPreference(savedGlobal)) {
            setMotionPreferenceState(savedGlobal);
            setMotionHasOverride(true);
            writeMotionDom(savedGlobal);
          } else {
            const osDefault = getOsDefaultMotion();
            setMotionPreferenceState(osDefault);
            setMotionHasOverride(false);
            writeMotionDom(osDefault);
          }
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
        const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
        if (savedLocale === "en" || savedLocale === "bn") {
          setLocaleState(savedLocale);
          document.documentElement.lang = savedLocale;
        }
        const savedMotion = localStorage.getItem(MOTION_STORAGE_KEY);
        if (isMotionPreference(savedMotion)) {
          setMotionPreferenceState(savedMotion);
          setMotionHasOverride(true);
          writeMotionDom(savedMotion);
        } else {
          const osDefault = getOsDefaultMotion();
          setMotionPreferenceState(osDefault);
          setMotionHasOverride(false);
          writeMotionDom(osDefault);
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
      .catch(() => { });
  }, [refreshUser]);

  useEffect(() => {
    if (locale !== "bn") return;
    let active = true;
    void import("@/locales/bn.json").then((mod) => {
      if (active) setBnDictState(mod.default);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      if (motionHasOverride) return;
      const next: MotionPreference = mq.matches ? "reduced" : "full";
      setMotionPreferenceState(next);
      writeMotionDom(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [motionHasOverride]);

  const setCurrency = useCallback(
    (next: string) => {
      setCurrencyState(next);
      if (user) {
        apiFetch("/api/settings", {
          method: "PATCH",
          keepalive: true,
          body: JSON.stringify({ currency: next }),
        }).catch(() => { });
      }
    },
    [user]
  );

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback(
    (next: LocaleCode) => {
      setLocaleState(next);
      setUser((prev) => (prev ? { ...prev, locale: next } : prev));
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // Ignore storage quota issues
      }
      if (user) {
        apiFetch("/api/settings", {
          method: "PATCH",
          keepalive: true,
          body: JSON.stringify({ locale: next }),
        }).catch(() => { });
      }
    },
    [user]
  );

  const setMotionPreference = useCallback(
    (next: MotionPreference) => {
      setMotionPreferenceState(next);
      setMotionHasOverride(true);
      writeMotionDom(next, { persistGlobal: true, userId: user?.id });
      if (user) {
        apiFetch("/api/settings", {
          method: "PATCH",
          body: JSON.stringify({ motionPreference: next }),
        }).catch(() => { });
      }
    },
    [user]
  );

  const resetMotionPreference = useCallback(() => {
    setMotionHasOverride(false);
    const osDefault = getOsDefaultMotion();
    setMotionPreferenceState(osDefault);
    writeMotionDom(osDefault);
    try {
      localStorage.removeItem(MOTION_STORAGE_KEY);
      if (user) {
        localStorage.removeItem(getMotionUserStorageKey(user.id));
      }
      document.cookie = "ea-motion=; path=/; max-age=0; SameSite=Lax";
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  const motionConfigMode: "user" | "always" | "never" = useMemo(() => {
    if (!motionHasOverride) return "user";
    return motionPreference === "full" ? "never" : "always";
  }, [motionHasOverride, motionPreference]);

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
    await apiFetch("/api/auth/logout", { method: "POST" }, false).catch(() => { });
    setUser(null);
    exitGuestMode();
  }, [exitGuestMode]);

  const t = useCallback(
    (key: string) => resolveDictKey(locale === "bn" && bnDictState ? bnDictState : enDict, key),
    [locale, bnDictState]
  );

  const coreValue = useMemo<AppCoreContextValue>(
    () => ({
      user,
      loadingUser,
      guestMode,
      currency,
      locale,
      privacyMode,
      motionPreference,
      motionHasOverride,
      motionConfigMode,
      rates,
      setTheme,
      toggleTheme,
      setCurrency,
      setLocale,
      setPrivacyMode,
      setMotionPreference,
      resetMotionPreference,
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
      currency,
      locale,
      privacyMode,
      motionPreference,
      motionHasOverride,
      motionConfigMode,
      rates,
      setTheme,
      toggleTheme,
      setCurrency,
      setLocale,
      setMotionPreference,
      resetMotionPreference,
      enterGuestMode,
      exitGuestMode,
      refreshUser,
      signOut,
      t,
    ]
  );

  const themeValue = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={themeValue}>
      <AppCoreContext.Provider value={coreValue}>{children}</AppCoreContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside AppProvider");
  }
  return ctx;
}

export function useAppCore(): AppCoreContextValue {
  const ctx = useContext(AppCoreContext);
  if (!ctx) {
    throw new Error("useAppCore must be used inside AppProvider");
  }
  return ctx;
}

export function useOptionalAppCore(): AppCoreContextValue | null {
  return useContext(AppCoreContext);
}

export function useApp(): AppContextValue {
  const core = useAppCore();
  const { theme } = useTheme();
  return useMemo(() => ({ ...core, theme }), [core, theme]);
}

export function useOptionalApp(): AppContextValue | null {
  const core = useContext(AppCoreContext);
  const themeCtx = useContext(ThemeContext);
  return useMemo(
    () => (core && themeCtx ? { ...core, theme: themeCtx.theme } : null),
    [core, themeCtx]
  );
}
