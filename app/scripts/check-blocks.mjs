#!/usr/bin/env node
/**
 * Static block contract & catalogue integrity linter (Rules B1-B10).
 * Usage: node scripts/check-blocks.mjs [rootAppDir]
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const targetArg = process.argv[2];
const appRoot = targetArg ? path.resolve(targetArg) : process.cwd();
const srcRoot = path.join(appRoot, "src");
const blocksCompDir = path.join(srcRoot, "components", "blocks");
const registryPath = path.join(srcRoot, "blocks", "registry.ts");
const manifestPath = path.join(srcRoot, "blocks", "manifest.ts");
const pageDescPath = path.join(srcRoot, "blocks", "page-descriptors.ts");
const testPath = path.join(srcRoot, "__tests__", "blocks.test.ts");

const REQUIRED_REFERENCE_BLOCK_IDS = [
  "link",
  "gather",
  "text-ribbon",
  "word-relay",
  "figure",
  "marquee",
  "grid",
  "reverb",
  "line-chart",
  "fraction",
  "meter",
  "radial-chart",
  "reading-trail",
  "note",
  "melody",
  "measure",
  "corners",
  "tabs",
  "rows",
  "input-group",
  "button",
  "toast",
  "navigation-menu",
  "badge",
  "slider",
  "avatar",
  "progress",
  "carousel",
  "hover-card",
  "toggle-group",
  "chart-area-gradient",
  "chart-radial-text",
  "chart-radar-dots",
  "chart-bar-active",
  "calendar",
  "spinner",
  "radio-group",
  "input-otp",
  "switch",
  "accordion",
  "skeleton",
];

const PLACEHOLDER_RE = /\b(?:lorem|ipsum|item\s*1|foo|foo[\s_-]*bar|bar[\s_-]*baz|placeholder\s+text|xxx)\b/i;
const HEX_COLOR_RE = /#[0-9a-fA-F]{3,8}\b/;
const PIXEL_LITERAL_RE = /\b\d+px\b|\[\d+px\]/;

const violations = [];
function addViolation(rule, file, message) {
  violations.push({
    rule,
    file: path.relative(appRoot, file),
    message,
  });
}

// B2: Registry / manifest / catalogue infrastructure existence
if (!fs.existsSync(blocksCompDir)) {
  addViolation("B2", blocksCompDir, "Missing src/components/blocks directory");
}
if (!fs.existsSync(registryPath)) {
  addViolation("B2", registryPath, "Missing src/blocks/registry.ts");
}
if (!fs.existsSync(manifestPath)) {
  addViolation("B2", manifestPath, "Missing src/blocks/manifest.ts");
}
if (!fs.existsSync(pageDescPath)) {
  addViolation("B6", pageDescPath, "Missing src/blocks/page-descriptors.ts");
}
if (!fs.existsSync(testPath)) {
  addViolation("B7", testPath, "Missing src/__tests__/blocks.test.ts");
}

const registrySrc = fs.existsSync(registryPath) ? fs.readFileSync(registryPath, "utf8") : "";
const manifestSrc = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, "utf8") : "";
const pageDescSrc = fs.existsSync(pageDescPath) ? fs.readFileSync(pageDescPath, "utf8") : "";
const testSrc = fs.existsSync(testPath) ? fs.readFileSync(testPath, "utf8") : "";

// Check required reference blocks exist cleanly
for (const refId of REQUIRED_REFERENCE_BLOCK_IDS) {
  const compFile = path.join(blocksCompDir, `${refId}.tsx`);
  if (!fs.existsSync(compFile)) {
    addViolation("B2", compFile, `Required catalogue block "${refId}" is not implemented`);
  }
}

const blockTsxFiles = fs.existsSync(blocksCompDir)
  ? fs
      .readdirSync(blocksCompDir)
      .filter((name) => name.endsWith(".tsx") && name !== "BlockRenderer.tsx" && name !== "index.tsx")
      .map((name) => path.join(blocksCompDir, name))
  : [];

const metaStatusById = new Map();
const localesEnPath = path.join(srcRoot, "locales", "en.json");
const localesEn = fs.existsSync(localesEnPath)
  ? JSON.parse(fs.readFileSync(localesEnPath, "utf8"))
  : {};

function evalMetaObject(metaFile) {
  const source = fs.readFileSync(metaFile, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const fakeRequire = (spec) => {
    if (spec === "@/locales/en.json") return localesEn;
    return {};
  };
  const fn = new Function("exports", "require", "module", transpiled);
  fn(mod.exports, fakeRequire, mod);
  const exportedKey = Object.keys(mod.exports).find((k) => k.endsWith("Meta"));
  return exportedKey ? mod.exports[exportedKey] : null;
}

for (const file of blockTsxFiles) {
  const id = path.basename(file, ".tsx");
  const metaFile = path.join(blocksCompDir, `${id}.meta.ts`);

  // B1: Sibling meta file
  if (!fs.existsSync(metaFile)) {
    addViolation("B1", file, `Block component "${id}.tsx" lacks sibling "${id}.meta.ts"`);
  } else {
    try {
      const meta = evalMetaObject(metaFile);
      if (!meta || typeof meta !== "object") {
        addViolation("B5", metaFile, `Could not read Meta export in "${id}.meta.ts"`);
      } else {
        metaStatusById.set(meta.id, meta.status);

        // B5: JSON-serialisable defaultProps & example
        for (const field of ["defaultProps", "example"]) {
          const val = meta[field];
          if (!val || typeof val !== "object") {
            addViolation("B5", metaFile, `${field} must be a non-null JSON object`);
            continue;
          }
          try {
            const roundTrip = JSON.parse(JSON.stringify(val));
            if (Object.keys(val).length !== Object.keys(roundTrip).length) {
              addViolation("B5", metaFile, `${field} lost non-JSON keys during round-trip`);
            }
          } catch (err) {
            addViolation("B5", metaFile, `${field} failed JSON.stringify: ${err.message}`);
          }
        }

        if (Array.isArray(meta.props) && meta.props.length > 0 && Object.keys(meta.example ?? {}).length === 0) {
          addViolation("B5", metaFile, "example must be non-empty when props exist");
        }

        // B8: No placeholder / lorem copy
        const textCheck = `${meta.summary ?? ""} ${JSON.stringify(meta.defaultProps ?? {})} ${JSON.stringify(meta.example ?? {})}`;
        const badMatch = PLACEHOLDER_RE.exec(textCheck);
        if (badMatch) {
          addViolation("B8", metaFile, `Disallowed placeholder phrase "${badMatch[0]}" in block meta/example`);
        }
      }
    } catch (err) {
      addViolation("B5", metaFile, `Error evaluating metadata: ${err.message}`);
    }
  }

  // B2: Registered in registry.ts and manifest.ts
  if (registrySrc && !registrySrc.includes(`@/components/blocks/${id}"`)) {
    addViolation("B2", file, `Block "${id}" is missing from src/blocks/registry.ts`);
  }
  if (manifestSrc && !manifestSrc.includes(`@/components/blocks/${id}"`)) {
    addViolation("B2", file, `Block "${id}" is missing from src/blocks/manifest.ts`);
  }

  const content = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);

  let hasNamedExport = false;
  sf.forEachChild((node) => {
    // B3: Export discipline (named exports only, no export default)
    if (ts.isExportAssignment(node)) {
      addViolation("B3", file, "Blocks must use named exports only (export default is forbidden)");
    }
    if (
      (ts.isFunctionDeclaration(node) || ts.isVariableStatement(node)) &&
      node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      hasNamedExport = true;
    }
    if (
      ts.isFunctionDeclaration(node) &&
      node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
    ) {
      addViolation("B3", file, "Default function export forbidden in block modules");
    }

    // B4: Purity — no @/app/**, no next/navigation, no useAppCore
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const modName = node.moduleSpecifier.text;
      if (modName.startsWith("@/app/") || modName.includes("/src/app/") || modName === "next/navigation") {
        addViolation("B4", file, `Impure import "${modName}" forbidden inside self-contained blocks`);
      }
      if (modName.startsWith("@/contexts/AppContext")) {
        addViolation("B4", file, `Context hook import "${modName}" forbidden inside pure blocks`);
      }
    }
  });

  if (!hasNamedExport) {
    addViolation("B3", file, "Block module has no named export");
  }

  if (/\buseApp(?:Core)?\s*\(/.test(content) || /\buse(?:Router|Pathname|SearchParams)\s*\(/.test(content)) {
    addViolation("B4", file, "Calling app/navigation hooks inside self-contained blocks is forbidden");
  }

  // B9: Design token hygiene (no hardcoded #hex or raw px values)
  if (HEX_COLOR_RE.test(content)) {
    const match = HEX_COLOR_RE.exec(content);
    addViolation("B9", file, `Hardcoded hex color literal "${match?.[0]}" found — use CSS variables/tokens`);
  }
  if (PIXEL_LITERAL_RE.test(content)) {
    const match = PIXEL_LITERAL_RE.exec(content);
    addViolation("B9", file, `Hardcoded pixel literal "${match?.[0]}" found — use spacing/type tokens`);
  }
}

// B6 & B10: Descriptor resolution & no planned IDs in page-descriptors.ts
if (pageDescSrc) {
  const idMatches = [...pageDescSrc.matchAll(/\bid:\s*["']([^"']+)["']/g)].map((m) => m[1]);
  for (const refId of idMatches) {
    if (!metaStatusById.has(refId)) {
      addViolation("B6", pageDescPath, `Descriptor references unregistered block id "${refId}"`);
    } else if (metaStatusById.get(refId) === "planned") {
      addViolation("B10", pageDescPath, `Page descriptor references "planned" block id "${refId}"`);
    }
  }
}

// B7: Contract test coverage verification
if (testSrc && (!testSrc.includes("BLOCKS") || !testSrc.includes("defaultProps"))) {
  addViolation("B7", testPath, "blocks.test.ts must iterate and render every entry in BLOCKS");
}

if (violations.length > 0) {
  console.error(`\n[check:blocks] Found ${violations.length} block contract violation(s):`);
  for (const v of violations) {
    console.error(`  - [${v.rule}] ${v.file}: ${v.message}`);
  }
  process.exit(1);
}

console.log(`[check:blocks] PASS — audited ${blockTsxFiles.length} blocks and descriptors cleanly (0 violations).`);
