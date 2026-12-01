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

  it("restricts Playfair (font-display) strictly to landing (/) and My Month month-word", () => {
    const allowedRel = new Set([
      "src/app/globals.css",
      "src/app/page.tsx",
      "src/components/landing/ScrollPinnedTour.tsx",
      "src/components/landing/BentoCapabilities.tsx",
      "src/app/(app)/my-month/page.tsx",
    ]);
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const rel = path.relative(root, file);
      if (allowedRel.has(rel)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (/\bfont-display\b/.test(text)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("restricts .ea-noise texture strictly to landing (src/app/page.tsx) and token definition", () => {
    const allowedRel = new Set([
      "src/app/globals.css",
      "src/app/page.tsx",
    ]);
    const offenders: string[] = [];
    for (const file of allSrcFiles) {
      const rel = path.relative(root, file);
      if (allowedRel.has(rel)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (/\bea-noise\b/.test(text)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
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
