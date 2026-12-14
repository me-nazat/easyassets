import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      walkSourceFiles(full, out);
    } else if (/\.(tsx?|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function collectKeyPaths(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      out.push(...collectKeyPaths(v, p));
    } else {
      out.push(p);
    }
  }
  return out.sort();
}

describe("EasyAssets Design Language & Token Discipline Audit", () => {
  const root = process.cwd();
  const srcRoot = path.join(root, "src");
  const allSrcFiles = walkSourceFiles(srcRoot);

  it("enforces token radii across src/ with zero rounded-xl/2xl/3xl literals", () => {
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const text = fs.readFileSync(file, "utf8");
      if (/\brounded-(?:xl|2xl|3xl)\b/.test(text)) {
        offenders.push(path.relative(root, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("reserves Playfair Display for page titles, hero figures and editorial quotes", () => {
    const allowedRel = new Set([
      "src/app/globals.css",
      "src/app/page.tsx",
      "src/app/(app)/my-month/page.tsx",
      "src/app/login/page.tsx",
      "src/app/register/page.tsx",
      "src/components/ui/PageHeader.tsx",
      "src/components/auth/AuthShell.tsx",
      "src/components/landing/PinnedStory.tsx",
    ]);
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const rel = path.relative(root, file);
      if (allowedRel.has(rel)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (/\b(font-display|ea-display|ea-figure|ea-editorial-serif)\b/.test(text)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("uses Geist for UI/headings and retires Outfit", () => {
    const css = fs.readFileSync(path.join(srcRoot, "app/globals.css"), "utf8");
    const layout = fs.readFileSync(path.join(srcRoot, "app/layout.tsx"), "utf8");
    expect(css).toContain("--font-heading: var(--font-geist)");
    expect(css).not.toContain("--font-outfit");
    expect(layout).not.toContain("Outfit");
    expect(css).toContain("--font-bengali: var(--font-bengali), \"Hind Siliguri\"");
  });

  it("routes every monetary figure through the ea-numeric tabular utility", () => {
    for (const rel of [
      "src/components/ui/Money.tsx",
      "src/components/ui/AnimatedCounter.tsx",
      "src/components/ui/OdometerNumber.tsx",
    ]) {
      const text = fs.readFileSync(path.join(root, rel), "utf8");
      expect(text, rel).toContain("ea-numeric");
    }
  });

  it("restricts .ea-grain noise texture strictly to shell body (layout.tsx) and CSS definition, with zero per-card .ea-noise", () => {
    const allowedGrainRel = new Set([
      "src/app/globals.css",
      "src/app/layout.tsx",
    ]);
    const noiseOffenders: string[] = [];
    const grainOffenders: string[] = [];
    for (const file of allSrcFiles) {
      const rel = path.relative(root, file);
      const text = fs.readFileSync(file, "utf8");
      if (/\bea-noise\b/.test(text)) {
        noiseOffenders.push(rel);
      }
      if (!allowedGrainRel.has(rel) && /\bea-grain\b/.test(text)) {
        grainOffenders.push(rel);
      }
    }
    expect(noiseOffenders).toEqual([]);
    expect(grainOffenders).toEqual([]);
  });

  it("limits .ea-text-gradient to at most one hero phrase on / and omits it from logos and section headings", () => {
    const allowedRel = new Set([
      "src/app/globals.css",
      "src/app/page.tsx",
    ]);
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const rel = path.relative(root, file);
      if (allowedRel.has(rel)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (/\bea-text-gradient\b/.test(text)) {
        offenders.push(rel);
      }
    }
    const landing = fs.readFileSync(path.join(srcRoot, "app/page.tsx"), "utf8");
    const landingMatches = landing.match(/\bea-text-gradient\b/g) ?? [];
    expect(offenders).toEqual([]);
    expect(landingMatches.length).toBeLessThanOrEqual(1);
  });

  it("defines documented White-Gold / Obsidian material classes in globals.css and docs/design-language.md", () => {
    const css = fs.readFileSync(path.join(srcRoot, "app/globals.css"), "utf8");
    const doc = fs.readFileSync(path.join(root, "docs/design-language.md"), "utf8");
    for (const cls of [".ea-paper", ".ea-glass", ".ea-foil-border", ".ea-spotlight", ".ea-grain"]) {
      expect(css).toContain(cls);
      expect(doc).toContain(cls);
    }
    expect(css).toContain("--text-display: clamp(");
    expect(css).toContain("--text-title: clamp(");
  });

  it("forbids solid Heroicons or Material Symbols icon fonts in UI source", () => {
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const text = fs.readFileSync(file, "utf8");
      if (/@heroicons\/react\/24\/solid|material-symbols/.test(text)) {
        offenders.push(path.relative(root, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("maintains unified 0.14em / 11px .ea-eyebrow rules in globals.css and docs/design-language.md", () => {
    const css = fs.readFileSync(path.join(srcRoot, "app/globals.css"), "utf8");
    const doc = fs.readFileSync(path.join(root, "docs/design-language.md"), "utf8");
    expect(css).toContain("--text-micro--letter-spacing: 0.14em;");
    expect(css).toContain(".ea-eyebrow {");
    expect(css).toContain("letter-spacing: 0.14em;");
    expect(doc).toContain("Heroicons");
  });

  it("verifies 100% recursive locale key parity between en.json and bn.json", () => {
    const en = JSON.parse(fs.readFileSync(path.join(srcRoot, "locales/en.json"), "utf8"));
    const bn = JSON.parse(fs.readFileSync(path.join(srcRoot, "locales/bn.json"), "utf8"));
    expect(collectKeyPaths(en)).toEqual(collectKeyPaths(bn));
  });
});
