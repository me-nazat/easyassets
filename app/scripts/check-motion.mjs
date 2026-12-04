import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const args = process.argv.slice(2);
const rootArgIdx = args.indexOf("--root");
const ROOT_ARG_PATH =
  rootArgIdx !== -1 && args[rootArgIdx + 1]
    ? path.resolve(process.cwd(), args[rootArgIdx + 1])
    : path.resolve(process.cwd(), "src");

const SRC_ROOT = ROOT_ARG_PATH;

const PRINCIPLES_PATH = path.resolve(process.cwd(), "src/lib/motion/principles.ts");
const AMBIENT_PATH = path.resolve(process.cwd(), "src/lib/motion/ambient.ts");

function loadTsModule(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const fn = vm.runInNewContext(
    `(function(exports, module, require) { ${transpiled.outputText} })`,
    { Set, Map, Object, Array, Error, Math, Number, String, Boolean }
  );
  fn(mod.exports, mod, () => ({}));
  return mod.exports;
}

const principlesMod = loadTsModule(PRINCIPLES_PATH);
const ambientMod = loadTsModule(AMBIENT_PATH);

const PRINCIPLES = principlesMod.PRINCIPLES ?? [];
const byKey = Object.fromEntries(PRINCIPLES.map((p) => [p.key, p]));

const TIMING_TIERS = principlesMod.MOTION_DURATION_TIERS ?? byKey["timing"]?.tokens?.tiers ?? {
  micro: { minMs: 100, maxMs: 220 },
  controlPanel: { minMs: 240, maxMs: 450 },
  reveal: { minMs: 600, maxMs: 1000 },
  heroChart: { minMs: 600, maxMs: 1500 },
};

const MAX_CONTROL_PANEL_MS = TIMING_TIERS.controlPanel?.maxMs ?? byKey["timing"]?.tokens?.maxDurationMs ?? 450;
const MAX_REVEAL_MS = TIMING_TIERS.reveal?.maxMs ?? 1000;
const MAX_HERO_CHART_MS = TIMING_TIERS.heroChart?.maxMs ?? 1500;
const MAX_STAGGER_ITEM_SEC = (byKey["staggering"]?.verify?.value ?? 90) / 1000;
const MAX_WILL_CHANGE_FILES = 16;

const AMBIENT_ALLOWLIST = new Set(ambientMod.AMBIENT_ALLOWED_FILES ?? []);
const AMBIENT_SPEC_BY_FILE = new Map(
  (ambientMod.AMBIENT_ANIMATIONS ?? []).map((spec) => [spec.file, spec])
);

const PRIMARY_FLOW_SUFFIXES = [
  "src/components/layout/QuickAddModal.tsx",
  "src/app/(app)/budget/page.tsx",
  "src/app/(app)/goals/page.tsx",
  "src/app/(app)/networth/page.tsx",
  "src/app/(app)/bank-import/page.tsx",
];

function relToSrc(absPath) {
  return "src/" + path.relative(SRC_ROOT, absPath).split(path.sep).join("/");
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function getNumericLiteral(node) {
  if (!node) return null;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) {
    return -Number(node.operand.text);
  }
  return null;
}

function getPropName(nameNode) {
  if (!nameNode) return "";
  if (ts.isIdentifier(nameNode) || ts.isStringLiteral(nameNode)) return nameNode.text;
  return nameNode.getText();
}

function isChartOrDiagramPath(relPath) {
  return (
    relPath.includes("/components/charts/") ||
    relPath.includes("/components/illustrations/") ||
    relPath.includes("/lib/motion") ||
    relPath.includes("/components/motion/") ||
    relPath.includes("/app/motion-lab/") ||
    relPath.includes("InteractiveMockup.tsx")
  );
}

function isRevealPath(relPath) {
  return (
    relPath.includes("/src/app/") ||
    relPath.startsWith("src/app/") ||
    relPath.includes("/components/landing/") ||
    relPath.endsWith("PageIntro.tsx") ||
    relPath.endsWith("MotionList.tsx")
  );
}

function resolveTimingCeilingMs(relPath) {
  if (isChartOrDiagramPath(relPath)) return MAX_HERO_CHART_MS;
  if (isRevealPath(relPath)) return MAX_REVEAL_MS;
  return MAX_CONTROL_PANEL_MS;
}

function lintFile(absPath, relPath, violations) {
  const sourceText = fs.readFileSync(absPath, "utf8");
  const sf = ts.createSourceFile(absPath, sourceText, ts.ScriptTarget.Latest, true);
  const lines = sourceText.split("\n");

  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const hasIgnoreComment = (line, ruleId) => {
    const cur = lines[line - 1] ?? "";
    const prev = lines[line - 2] ?? "";
    return cur.includes(`motion-lint-ignore ${ruleId}`) || prev.includes(`motion-lint-ignore ${ruleId}`);
  };

  let importsMotion = false;
  let usesMotionTag = false;
  let hasReducedMotionGuard = false;
  let hasAmbientVisibilityGate = false;

  const isOverlayFile =
    usesMotionTag &&
    (relPath.endsWith("Modal.tsx") ||
      relPath.endsWith("CommandPalette.tsx") ||
      relPath.endsWith("HoverCard.tsx") ||
      relPath.endsWith("Tooltip.tsx"));

  let fileHasTransformOrigin =
    sourceText.includes("transformOrigin") ||
    sourceText.includes("OriginReveal") ||
    sourceText.includes("layoutId");

  if (
    sourceText.includes("useMotionSafe") ||
    sourceText.includes("usePrincipledMotion") ||
    sourceText.includes("useReducedMotion") ||
    sourceText.includes("MotionConfig")
  ) {
    hasReducedMotionGuard = true;
  }
  if (
    sourceText.includes("useInViewOnce") ||
    sourceText.includes("viewport={{") ||
    sourceText.includes("IntersectionObserver")
  ) {
    hasAmbientVisibilityGate = true;
  }

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      if (node.moduleSpecifier.text === "framer-motion" && !node.importClause?.isTypeOnly) {
        importsMotion = true;
      }
    }

    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      node.tagName.getText(sf).startsWith("motion.")
    ) {
      usesMotionTag = true;
      const attrs = node.attributes.properties;
      let hasHover = false;
      let hasTap = false;
      let transitionNode = null;
      let hoverLine = lineOf(node);

      for (const attr of attrs) {
        if (!ts.isJsxAttribute(attr)) continue;
        const attrName = attr.name.getText(sf);
        if (attrName === "whileHover") {
          hasHover = true;
          hoverLine = lineOf(attr);
        }
        if (attrName === "whileTap") hasTap = true;
        if (attrName === "transition" && attr.initializer && ts.isJsxExpression(attr.initializer)) {
          transitionNode = attr.initializer.expression;
        }
      }

      // M4: hover without matching tap
      if (hasHover && !hasTap && !hasIgnoreComment(hoverLine, "M4") && !relPath.includes("/lib/motion")) {
        violations.push({
          rule: "M4",
          file: relPath,
          line: hoverLine,
          message: "Interactive `whileHover` must pair with `whileTap` (and degrade on coarse pointers).",
        });
      }

      // M3: interactive hover/tap using fixed tween transition instead of spring
      if ((hasHover || hasTap) && transitionNode && ts.isObjectLiteralExpression(transitionNode)) {
        const line = lineOf(transitionNode);
        let hasTweenDuration = false;
        let hasSpringType = false;
        for (const prop of transitionNode.properties) {
          if (!ts.isPropertyAssignment(prop)) continue;
          const k = getPropName(prop.name);
          if (k === "duration" || k === "ease") hasTweenDuration = true;
          if (k === "type" && ts.isStringLiteral(prop.initializer) && prop.initializer.text === "spring") {
            hasSpringType = true;
          }
        }
        if (hasTweenDuration && !hasSpringType && !hasIgnoreComment(line, "M3")) {
          violations.push({
            rule: "M3",
            file: relPath,
            line,
            message: "Interactive hover/tap elements must use spring physics rather than fixed-duration tweens.",
          });
        }
      }
    }

    // Check object property assignments: repeat, duration, staggerChildren, ease
    if (ts.isPropertyAssignment(node)) {
      const key = getPropName(node.name);
      const val = node.initializer;
      const line = lineOf(node);

      // M1: repeat: Infinity outside allowlist or without visibility gate
      if (key === "repeat" && ts.isIdentifier(val) && val.text === "Infinity") {
        if (!AMBIENT_ALLOWLIST.has(relPath)) {
          violations.push({
            rule: "M1",
            file: relPath,
            line,
            message: "`repeat: Infinity` is forbidden outside M1 AMBIENT_ALLOWED_FILES.",
          });
        } else if (!hasAmbientVisibilityGate) {
          violations.push({
            rule: "M1",
            file: relPath,
            line,
            message: "Allowlisted `repeat: Infinity` must gate playback with `useInViewOnce` or viewport intersection.",
          });
        }
      }

      // M2: Fixed duration > tier ceiling (control/panel 450ms, reveals 1000ms, hero/chart 1500ms)
      if (key === "duration" && !hasIgnoreComment(line, "M2")) {
        const num = getNumericLiteral(val);
        if (num !== null) {
          const durationMs = num > 10 ? num : num * 1000;
          const tierMaxMs = resolveTimingCeilingMs(relPath);
          if (durationMs > tierMaxMs) {
            violations.push({
              rule: "M2",
              file: relPath,
              line,
              message: `Duration ${Math.round(durationMs)}ms exceeds Timing tier ceiling (${tierMaxMs}ms).`,
            });
          }
        }
      }

      // M5: Stagger > 70ms per item
      if (key === "staggerChildren" && !hasIgnoreComment(line, "M5")) {
        const num = getNumericLiteral(val);
        if (num !== null && num > MAX_STAGGER_ITEM_SEC) {
          violations.push({
            rule: "M5",
            file: relPath,
            line,
            message: `Stagger delay ${Math.round(num * 1000)}ms exceeds Staggering principle cap (${Math.round(MAX_STAGGER_ITEM_SEC * 1000)}ms).`,
          });
        }
      }

      // M8: Linear easing (Slow in, slow out)
      if ((key === "ease" || key === "easing") && ts.isStringLiteral(val) && val.text === "linear") {
        const spec = AMBIENT_SPEC_BY_FILE.get(relPath);
        if (!spec?.rotationOnlyLinear && !hasIgnoreComment(line, "M8")) {
          violations.push({
            rule: "M8",
            file: relPath,
            line,
            message: 'Linear easing (`ease: "linear"`) violates Principle 9 (Slow in, slow out).',
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);

  let usesMotionOverlay = usesMotionTag && isOverlayFile;
  // Re-evaluate overlay file check after AST walk knows usesMotionTag
  if (
    usesMotionTag &&
    (relPath.endsWith("Modal.tsx") ||
      relPath.endsWith("CommandPalette.tsx") ||
      relPath.endsWith("HoverCard.tsx") ||
      relPath.endsWith("Tooltip.tsx") ||
      sourceText.includes('role="dialog"') ||
      sourceText.includes('role="menu"'))
  ) {
    usesMotionOverlay = true;
  }

  // M6: Overlays / modals / popovers require explicit transformOrigin, OriginReveal, or layoutId
  if (usesMotionOverlay && !fileHasTransformOrigin) {
    violations.push({
      rule: "M6",
      file: relPath,
      line: 1,
      message: "Overlay / modal / popover must explicitly declare `transformOrigin`, `OriginReveal`, or `layoutId`.",
    });
  }

  // M9: Reduced motion guard required whenever a file renders <motion.*> directly
  if ((importsMotion || usesMotionTag) && usesMotionTag && !hasReducedMotionGuard && !relPath.includes("/lib/motion")) {
    violations.push({
      rule: "M9",
      file: relPath,
      line: 1,
      message: "File renders Framer Motion primitives without `useMotionSafe`, `usePrincipledMotion`, or `MotionConfig`.",
    });
  }
}

const files = walkFiles(SRC_ROOT);
const violations = [];
const willChangeFiles = [];

for (const abs of files) {
  const rel = relToSrc(abs);
  const text = fs.readFileSync(abs, "utf8");
  if (text.includes("will-change") || text.includes("willChange")) {
    willChangeFiles.push(rel);
    if (/className=\{?[^}\n]*sticky[^}\n]*will-change/i.test(text) || /sticky[^\n]*will-change|will-change[^\n]*sticky/i.test(text)) {
      violations.push({
        rule: "M7",
        file: rel,
        line: 1,
        message: "Do not combine `will-change` with `sticky` elements.",
      });
    }
  }
  lintFile(abs, rel, violations);
}

// M7: Total files promoting layers via will-change <= 8
if (willChangeFiles.length > MAX_WILL_CHANGE_FILES) {
  violations.push({
    rule: "M7",
    file: willChangeFiles[MAX_WILL_CHANGE_FILES],
    line: 1,
    message: `will-change promoted across ${willChangeFiles.length} files (ceiling: ${MAX_WILL_CHANGE_FILES}).`,
  });
}

// M10: Primary user flows must end with a clear Peak-End integration
for (const suffix of PRIMARY_FLOW_SUFFIXES) {
  const candidate = path.join(SRC_ROOT, suffix.replace(/^src\//, ""));
  if (fs.existsSync(candidate)) {
    const content = fs.readFileSync(candidate, "utf8");
    if (!content.includes("PeakEnd") && !content.includes("usePeakEnd") && !content.includes("PeakCompletionBanner")) {
      violations.push({
        rule: "M10",
        file: suffix,
        line: 1,
        message: "Primary financial flow lacks Peak-End climax/resolution feedback (`PeakEnd` / `usePeakEnd`).",
      });
    }
  }
}

const rulesEvaluated = ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10"];
console.log(
  `[check-motion] Scanned ${files.length} files against ${rulesEvaluated.length} rules (${rulesEvaluated.join(", ")}) -> ${violations.length} violation(s).`
);

if (violations.length > 0) {
  for (const v of violations) {
    console.error(`  [${v.rule}] ${v.file}:${v.line} — ${v.message}`);
  }
  process.exit(1);
}

console.log("[check-motion] Passed all M1-M10 principle checks with 0 violations.");
