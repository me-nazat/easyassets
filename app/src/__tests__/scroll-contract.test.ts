import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const APP_ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(APP_ROOT, relPath), "utf8");
}

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("Liquid Scroll Architecture Contracts", () => {
  it("derives anchor offsets from --app-header-h and --ea-anchor-gap with calibrated Framer-driven Lenis", () => {
    const smoothScroll = readSrc("src/components/ui/SmoothScroll.tsx");
    expect(smoothScroll).toContain('"--app-header-h"');
    expect(smoothScroll).toContain('"--ea-anchor-gap"');
    expect(smoothScroll).not.toMatch(/offset\s*:\s*-?(72|80)\b/);
    expect(smoothScroll).not.toContain("HEADER_ANCHOR_OFFSET = -");
    expect(smoothScroll).toContain("export function SmoothScroll");
    expect(smoothScroll).toContain("export function useSmoothScroll");
    expect(smoothScroll).toContain("lerp: 0.085");
    expect(smoothScroll).toContain("wheelMultiplier: 0.95");
    expect(smoothScroll).toContain("touchMultiplier: 1.5");
    expect(smoothScroll).toContain("syncTouch: false");
    expect(smoothScroll).toContain("autoRaf: false");
    expect(smoothScroll).toContain("frame.update");
    expect(smoothScroll).toContain("cancelFrame");
  });

  it("defines scroll-padding-top, anchor geometry tokens, and real frosted .ea-glass in globals.css", () => {
    const css = readSrc("src/app/globals.css");
    expect(css).toContain("--app-header-h: 65px;");
    expect(css).toContain("--ea-anchor-gap: 16px;");
    expect(css).toMatch(/html\s*\{[^}]*scroll-padding-top:\s*var\(--app-header-h\)/);
    expect(css).toContain("scroll-margin-top:");
    expect(css).toMatch(/\.ea-glass\s*\{[^}]*backdrop-filter:\s*blur\(18px\)\s+saturate\(140%\)/);
  });

  it("mounts a single shared SmoothScroll instance inside AppProviders without duplicate route wrappers", () => {
    const providers = readSrc("src/components/layout/AppProviders.tsx");
    const shell = readSrc("src/components/layout/AppShell.tsx");
    const landing = readSrc("src/app/page.tsx");
    const blocks = readSrc("src/app/blocks/page.tsx");
    expect(providers).toContain("SmoothScroll");
    expect(providers).toContain('strategy="auto"');
    expect(providers).toContain("HeaderHeightProvider");
    expect(shell).not.toContain("<SmoothScroll");
    expect(landing).not.toContain("<SmoothScroll");
    expect(blocks).not.toContain("<SmoothScroll");
  });

  it("constrains desktop sidebar height to the viewport and keeps mobile nav & table header blur-free", () => {
    const shell = readSrc("src/components/layout/AppShell.tsx");
    const table = readSrc("src/components/ui/Table.tsx");

    expect(shell).toMatch(/<aside[\s\S]*lg:sticky[\s\S]*lg:top-0[\s\S]*lg:h-\[100dvh\][\s\S]*lg:overflow-hidden/);
    expect(shell).toContain("overscroll-contain");
    expect(shell).not.toMatch(/<nav[\s\S]*data-mobile-bar[\s\S]*(?:ea-glass|backdrop-blur)/);
    expect(table).not.toMatch(/<thead[\s\S]*(?:ea-glass|backdrop-blur)/);
  });

  it("restricts frosted glass / backdrop-blur strictly to topbar, sidebar, command palette, popovers, and sticky headers", () => {
    const allowedBlurFiles = new Set([
      "src/app/page.tsx",
      "src/components/landing/LandingHeader.tsx",
      "src/app/blocks/page.tsx",
      "src/app/motion-lab/page.tsx",
      "src/app/(app)/transactions/page.tsx",
      "src/components/layout/AppShell.tsx",
      "src/components/ui/CommandPalette.tsx",
      "src/components/ui/Dropdown.tsx",
      "src/components/ui/HoverCard.tsx",
      "src/components/dev/ScrollHUD.tsx",
    ]);
    const files = walkTsFiles(path.join(APP_ROOT, "src"));
    const offenders: string[] = [];
    for (const abs of files) {
      const rel = path.relative(APP_ROOT, abs);
      if (allowedBlurFiles.has(rel)) continue;
      const text = fs.readFileSync(abs, "utf8");
      if (/(?<!--)\bea-glass\b|backdrop-blur/.test(text)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });
});
