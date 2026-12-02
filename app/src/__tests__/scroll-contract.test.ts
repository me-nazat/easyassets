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
  it("derives anchor offsets from --app-header-h and --ea-anchor-gap with zero literal -80/-72 overrides", () => {
    const smoothScroll = readSrc("src/components/ui/SmoothScroll.tsx");
    expect(smoothScroll).toContain('"--app-header-h"');
    expect(smoothScroll).toContain('"--ea-anchor-gap"');
    expect(smoothScroll).not.toMatch(/offset\s*:\s*-?(72|80)\b/);
    expect(smoothScroll).not.toContain("HEADER_ANCHOR_OFFSET = -");
    expect(smoothScroll).toContain("export function SmoothScroll");
    expect(smoothScroll).toContain("export function useSmoothScroll");
    expect(smoothScroll).toContain("syncTouch: true");
  });

  it("defines scroll-padding-top on html and single-source CSS geometry tokens in globals.css", () => {
    const css = readSrc("src/app/globals.css");
    expect(css).toContain("--app-header-h: 65px;");
    expect(css).toContain("--ea-anchor-gap: 16px;");
    expect(css).toMatch(/html\s*\{[^}]*scroll-padding-top:\s*var\(--app-header-h\)/);
    expect(css).toContain("scroll-margin-top:");
    expect(css).not.toMatch(/\.ea-glass\s*\{[^}]*backdrop-filter:/);
  });

  it("does not instantiate Lenis globally inside AppProviders", () => {
    const providers = readSrc("src/components/layout/AppProviders.tsx");
    expect(providers).not.toContain("SmoothScroll");
    expect(providers).not.toContain("lenis");
    expect(providers).toContain("HeaderHeightProvider");
  });

  it("constrains desktop sidebar height to the viewport and keeps sticky chrome blur-free", () => {
    const shell = readSrc("src/components/layout/AppShell.tsx");
    const table = readSrc("src/components/ui/Table.tsx");

    expect(shell).toMatch(/<aside[\s\S]*lg:sticky[\s\S]*lg:top-0[\s\S]*lg:h-\[100dvh\][\s\S]*lg:overflow-hidden/);
    expect(shell).toContain("overscroll-contain");
    expect(shell).not.toMatch(/<header[\s\S]*backdrop-blur/);
    expect(shell).not.toMatch(/<nav[\s\S]*data-mobile-bar[\s\S]*backdrop-blur/);
    expect(table).not.toMatch(/<thead[\s\S]*backdrop-blur/);
  });

  it("limits backdrop-blur usage to static modal overlays (<= 3 sites repo-wide)", () => {
    const files = walkTsFiles(path.join(APP_ROOT, "src"));
    let blurMatches = 0;
    for (const abs of files) {
      const text = fs.readFileSync(abs, "utf8");
      const matches = text.match(/backdrop-blur/g);
      if (matches) blurMatches += matches.length;
    }
    expect(blurMatches).toBeLessThanOrEqual(3);
  });
});
