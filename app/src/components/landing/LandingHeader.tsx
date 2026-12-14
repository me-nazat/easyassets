"use client";

import { useEffect, useState, type RefObject } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bars3Icon, MoonIcon, SunIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { BlockDescriptor } from "@/blocks";
import type { useLandingPage } from "@/hooks/useLandingPage";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";

type LandingVm = ReturnType<typeof useLandingPage>;

export function LandingHeader({
  vm,
  headerRef,
  navMenuBlock,
  navItems,
  activeHref,
}: {
  vm: LandingVm;
  headerRef: RefObject<HTMLElement | null>;
  navMenuBlock: BlockDescriptor;
  navItems: ReadonlyArray<{ id: string; label: string; href: string }>;
  activeHref: string;
}) {
  const { enabled } = useMotionSafe();
  const { t, user } = vm;
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={headerRef}
      data-app-header="true"
      data-scrolled="false"
      className="sticky top-0 z-40 border-b border-transparent bg-transparent shadow-none transition-[background-color,border-color,box-shadow,backdrop-filter] duration-[var(--duration-small)] data-[scrolled=true]:border-[var(--ea-gold-border)] data-[scrolled=true]:bg-[var(--ea-glass)] data-[scrolled=true]:shadow-[var(--ea-elev-2)] data-[scrolled=true]:backdrop-blur-[18px] data-[scrolled=true]:backdrop-saturate-[140%]"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          aria-label={`EasyAssets ${t("nav.mobileHome")}`}
          className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
        >
          <EasyAssetsLogo animated />
        </Link>

        <div className="hidden lg:block">
          <BlockRenderer descriptor={navMenuBlock} runtimeProps={{ activeHref }} />
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            {...vm.chipMotion}
            onClick={() => vm.setLocale(vm.locale === "en" ? "bn" : "en")}
            aria-label={`${t("common.language")}: ${vm.locale === "en" ? "English" : "বাংলা"}`}
            className="ea-focus-outline hidden h-9 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer sm:inline-flex"
          >
            {vm.locale === "en" ? "EN" : "বাং"}
          </motion.button>
          <motion.button
            type="button"
            data-theme-toggle-trigger="true"
            whileTap={vm.iconMotion.whileTap}
            whileHover={enabled ? { y: -1, transition: SPRINGS.snappy } : undefined}
            onClick={(event) => vm.toggleTheme(event)}
            aria-label={t("common.theme")}
            className="ea-focus-outline ea-hit-expand flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {vm.theme === "dark" ? (
                <motion.span
                  key="sun"
                  initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  className="inline-flex"
                >
                  <SunIcon className="h-4 w-4 text-[var(--ea-gold)]" strokeWidth={1.5} aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  className="inline-flex"
                >
                  <MoonIcon className="h-4 w-4 text-[var(--ea-primary-text)]" strokeWidth={1.5} aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          {user ? (
            <Link href="/dashboard" className="hidden sm:inline-flex">
              <Button size="sm" sheen>
                {t("landing.goDashboard")}
              </Button>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-9 items-center whitespace-nowrap rounded-[var(--radius-control)] px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] transition-colors hover:bg-[var(--ea-surface-hover)]/70 hover:text-[var(--ea-ink)] sm:inline-flex"
              >
                {t("landing.signIn")}
              </Link>
              <Link href="/register" className="hidden sm:inline-flex">
                <Button size="sm" sheen>
                  {t("landing.openVault")}
                </Button>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            aria-label={mobileOpen ? t("common.closeMenu") : t("common.openMenu")}
            className="ea-focus-outline ea-hit-expand inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer lg:hidden"
          >
            <motion.span
              animate={{ rotate: mobileOpen ? 90 : 0 }}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className="inline-flex"
            >
              {mobileOpen ? (
                <XMarkIcon className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Bars3Icon className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden="true" />
              )}
            </motion.span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="landing-mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className="absolute inset-x-0 top-full z-50 border-b border-[var(--ea-gold-border)] bg-[var(--ea-surface)] shadow-[var(--ea-elev-2)] lg:hidden"
          >
            <nav aria-label={t("nav.modulesTitle")} className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const isActive = activeHref === item.href;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={isActive ? "location" : undefined}
                        className={
                          isActive
                            ? "ea-focus-outline flex items-center rounded-[var(--ea-radius-sm)] bg-[var(--ea-gold-soft)] px-3 py-2 text-sm font-semibold text-[var(--ea-primary-text)]"
                            : "ea-focus-outline flex items-center rounded-[var(--ea-radius-sm)] px-3 py-2 text-sm font-medium text-[var(--ea-ink-secondary)] transition-colors hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)]"
                        }
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ea-divider)] pt-3 sm:hidden">
                <button
                  type="button"
                  onClick={() => vm.setLocale(vm.locale === "en" ? "bn" : "en")}
                  className="ea-focus-outline inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer"
                >
                  {vm.locale === "en" ? "EN" : "বাং"}
                </button>
                {user ? (
                  <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button size="sm" sheen className="w-full">
                      {t("landing.goDashboard")}
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="ea-focus-outline inline-flex h-9 items-center rounded-[var(--radius-control)] px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] transition-colors hover:text-[var(--ea-ink)]"
                    >
                      {t("landing.signIn")}
                    </Link>
                    <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                      <Button size="sm" sheen className="w-full">
                        {t("landing.openVault")}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
