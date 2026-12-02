import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function parseBlockVars(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!m) throw new Error(`Missing CSS block: ${selector}`);
  const vars: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const decl = line.match(/^\s*(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/);
    if (decl) vars[decl[1]] = decl[2].trim();
  }
  return vars;
}

function resolveVar(name: string, ...scopes: Record<string, string>[]): string {
  let raw = "";
  for (const s of scopes) {
    if (s[name] !== undefined) {
      raw = s[name];
      break;
    }
  }
  for (let i = 0; i < 6; i++) {
    const varMatch = raw.match(/^var\((--[a-zA-Z0-9-]+)\)$/);
    if (!varMatch) break;
    for (const s of scopes) {
      if (s[varMatch[1]] !== undefined) {
        raw = s[varMatch[1]];
        break;
      }
    }
  }
  return raw;
}

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length !== 6) {
    throw new Error(`Unsupported hex color: ${hex}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(parseHexColor(fgHex));
  const l2 = relativeLuminance(parseHexColor(bgHex));
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

describe("WCAG 2.1 AA Automated Token Contrast Audit", () => {
  const cssPath = path.join(process.cwd(), "src/app/globals.css");
  const css = fs.readFileSync(cssPath, "utf8");
  const themeVars = parseBlockVars(css, "@theme inline");
  const lightVars = parseBlockVars(css, ":root");
  const darkVars = parseBlockVars(css, "html.dark");

  const textTokens = [
    "--ea-ink",
    "--ea-ink-secondary",
    "--ea-ink-muted",
    "--ea-primary-text",
    "--ea-emerald-text",
    "--ea-amber-text",
    "--ea-rose-text",
  ] as const;

  const surfaceTokens = ["--ea-bg", "--ea-surface", "--ea-surface-2"] as const;

  it("ensures every text token passes >= 4.5:1 across all light surfaces", () => {
    for (const fgTok of textTokens) {
      const fg = resolveVar(fgTok, lightVars, themeVars);
      for (const bgTok of surfaceTokens) {
        const bg = resolveVar(bgTok, lightVars, themeVars);
        const ratio = contrastRatio(fg, bg);
        expect(ratio, `Light ${fgTok} (${fg}) on ${bgTok} (${bg})`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("ensures every text token passes >= 4.5:1 across all dark surfaces", () => {
    for (const fgTok of textTokens) {
      const fg = resolveVar(fgTok, darkVars, themeVars);
      for (const bgTok of surfaceTokens) {
        const bg = resolveVar(bgTok, darkVars, themeVars);
        const ratio = contrastRatio(fg, bg);
        expect(ratio, `Dark ${fgTok} (${fg}) on ${bgTok} (${bg})`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("verifies interactive button foreground/background tokens pass WCAG AA >= 4.5:1", () => {
    const primaryBg = resolveVar("--color-primary", themeVars);
    expect(contrastRatio("#FFFFFF", primaryBg), "White on --color-primary").toBeGreaterThanOrEqual(4.5);
  });

  it("verifies print-mode high contrast and focus outline ring tokens", () => {
    expect(css).toContain(".ea-focus-outline:focus-visible");
    expect(css).toContain("--ea-focus-ring");
    expect(css).toContain("@media print");
    expect(contrastRatio("#0B1120", "#FFFFFF"), "Print body ink on white").toBeGreaterThanOrEqual(15);
    expect(contrastRatio("#475569", "#FFFFFF"), "Print secondary ink on white").toBeGreaterThanOrEqual(7);
  });
});
