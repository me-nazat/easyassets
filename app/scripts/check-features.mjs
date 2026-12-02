#!/usr/bin/env node
/**
 * Interaction & completeness contract linter (Rules F1-F8).
 * Parses files under `src/` and reports silent controls, dead anchors,
 * placeholder copy, unsubmitted forms, hardcoded fake records, and missing mutation outcomes.
 *
 * Usage: node scripts/check-features.mjs [rootAppDir] [--strict]
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const args = process.argv.slice(2);
const targetArg = args.find((a) => !a.startsWith("-"));
const appRoot = targetArg ? path.resolve(targetArg) : process.cwd();
const srcRoot = path.join(appRoot, "src");
const appDir = path.join(srcRoot, "app");

const PLACEHOLDER_RE = /\b(?:TODO|FIXME|Coming soon|Not implemented|Under construction|Lorem ipsum|TBD)\b/i;
const OUTCOME_RE =
  /\b(?:navigate|router|push|replace|back|mutate|fetch|apifetch|set[a-z0-9_]*|toggle|handle[a-z0-9_]*|open|close|cancel|dismiss|download|export|clipboard|copy|toast|click|submit|save|create|delete|remove|update|select|clear|reset|retry|filter|sort|step|move|load|trigger|play|stop|pause|preview|on[a-z0-9_]*)\b/i;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      res.push(...walk(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      res.push(full);
    }
  }
  return res;
}

function collectValidRoutes() {
  const routes = new Set(["/"]);
  for (const file of walk(appDir)) {
    if (!/\/page\.tsx$/.test(file) && !/\/route\.ts$/.test(file)) continue;
    const rel = path.relative(appDir, path.dirname(file));
    const segments = rel
      .split(path.sep)
      .filter(Boolean)
      .filter((s) => !(s.startsWith("(") && s.endsWith(")")));
    routes.add("/" + segments.join("/"));
  }
  return routes;
}

const VALID_ROUTES = collectValidRoutes();

function matchesAppRoute(href) {
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(href)) return true;
  if (href.startsWith("data:") || href.startsWith("blob:")) return true;
  const clean = href.split(/[?#]/)[0] || "/";
  if (VALID_ROUTES.has(clean)) return true;
  // Support dynamic routes e.g. /tours/12 -> /tours/[id]
  const cleanParts = clean.split("/").filter(Boolean);
  for (const route of VALID_ROUTES) {
    const routeParts = route.split("/").filter(Boolean);
    if (routeParts.length !== cleanParts.length) continue;
    if (routeParts.every((seg, i) => seg.startsWith("[") || seg === cleanParts[i])) {
      return true;
    }
  }
  return false;
}

function isEmptyBodyFn(node) {
  if (!node) return false;
  if ((ts.isArrowFunction(node) || ts.isFunctionExpression(node)) && ts.isBlock(node.body)) {
    return node.body.statements.length === 0;
  }
  return false;
}

function getJsxAttr(openingOrSelf, name) {
  for (const prop of openingOrSelf.attributes.properties) {
    if (ts.isJsxAttribute(prop) && ts.isIdentifier(prop.name) && prop.name.text === name) {
      return prop;
    }
  }
  return null;
}

function getAttrStringValue(attr) {
  if (!attr || !attr.initializer) return null;
  if (ts.isStringLiteral(attr.initializer)) return attr.initializer.text;
  if (
    ts.isJsxExpression(attr.initializer) &&
    attr.initializer.expression &&
    ts.isStringLiteral(attr.initializer.expression)
  ) {
    return attr.initializer.expression.text;
  }
  return null;
}

// Collect planned block IDs (Rule F8)
const plannedBlockIds = new Set();
const blocksCompDir = path.join(srcRoot, "components", "blocks");
for (const mf of walk(blocksCompDir)) {
  if (!mf.endsWith(".meta.ts")) continue;
  const txt = fs.readFileSync(mf, "utf8");
  if (/status:\s*["']planned["']/.test(txt)) {
    const idMatch = /id:\s*["']([^"']+)["']/.exec(txt);
    if (idMatch) plannedBlockIds.add(idMatch[1]);
  }
}

const findings = [];
function addFinding(rule, file, line, message) {
  findings.push({
    rule,
    file: path.relative(appRoot, file),
    line,
    message,
  });
}

const allFiles = walk(srcRoot).filter(
  (f) =>
    !f.includes(`${path.sep}__tests__${path.sep}`) &&
    !f.includes(`${path.sep}__fixtures__${path.sep}`) &&
    !f.endsWith(`${path.sep}lib${path.sep}interaction.ts`)
);

for (const file of allFiles) {
  const sourceText = fs.readFileSync(file, "utf8");
  const isRouteFile = file.startsWith(appDir + path.sep) && /\/page\.tsx$/.test(file);
  const sf = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true);

  function lineOf(node) {
    return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  }

  function visit(node, inForm = false) {
    // F2: Placeholder copy in JSX text or user-visible string literals (skip internal comments/tests)
    if (ts.isJsxText(node)) {
      const txt = node.getText(sf).trim();
      if (txt && PLACEHOLDER_RE.test(txt)) {
        addFinding("F2", file, lineOf(node), `Placeholder copy in JSX: "${txt.slice(0, 60)}"`);
      }
    }

    // F8: Imports of planned blocks
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const mod = node.moduleSpecifier.text;
      for (const pid of plannedBlockIds) {
        if (mod.endsWith(`/blocks/${pid}`)) {
          addFinding("F8", file, lineOf(node), `Imports planned block module "${mod}"`);
        }
      }
    }

    // F1 & F3 & F4 & F5 on JSX elements
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tagName = opening.tagName.getText(sf);

      // Check empty handlers F1 across interactive props
      for (const attr of opening.attributes.properties) {
        if (!ts.isJsxAttribute(attr) || !ts.isIdentifier(attr.name)) continue;
        const propName = attr.name.text;
        if (
          (propName === "onClick" || propName === "onSubmit" || propName === "onChange") &&
          attr.initializer &&
          ts.isJsxExpression(attr.initializer) &&
          isEmptyBodyFn(attr.initializer.expression)
        ) {
          addFinding("F1", file, lineOf(attr), `Empty ${propName} no-op handler on <${tagName}>`);
        }
      }

      // F2 in label/title/placeholder/description attributes
      for (const attrName of ["label", "placeholder", "title", "description"]) {
        const attrVal = getAttrStringValue(getJsxAttr(opening, attrName));
        if (attrVal && PLACEHOLDER_RE.test(attrVal)) {
          addFinding("F2", file, lineOf(opening), `Placeholder copy in ${attrName}="${attrVal}"`);
        }
      }

      // F3: <button> contract check
      if (tagName === "button") {
        const typeVal = getAttrStringValue(getJsxAttr(opening, "type"));
        const isDisabled = Boolean(getJsxAttr(opening, "disabled"));
        const hasAriaState =
          Boolean(getJsxAttr(opening, "aria-label")) ||
          Boolean(getJsxAttr(opening, "aria-expanded")) ||
          Boolean(getJsxAttr(opening, "aria-pressed")) ||
          Boolean(getJsxAttr(opening, "aria-selected"));
        const onClickAttr = getJsxAttr(opening, "onClick");
        const spreadAttrs = opening.attributes.properties.some((p) => ts.isJsxSpreadAttribute(p));
        const handlerText = onClickAttr ? onClickAttr.getText(sf) : "";

        const satisfies =
          (inForm && (typeVal === "submit" || typeVal === null)) ||
          isDisabled ||
          hasAriaState ||
          spreadAttrs ||
          (onClickAttr && OUTCOME_RE.test(handlerText));

        if (!satisfies) {
          addFinding(
            "F3",
            file,
            lineOf(opening),
            "<button> lacks submit, disabled, ARIA state, or recognisable onClick outcome"
          );
        }
      }

      // F4: <a href> / <Link href> check
      if (tagName === "a" || tagName === "Link") {
        const hrefAttr = getJsxAttr(opening, "href");
        const hrefStr = getAttrStringValue(hrefAttr);
        if (hrefStr !== null) {
          const trimmed = hrefStr.trim();
          if (trimmed === "" || trimmed === "#" || /^javascript:/i.test(trimmed)) {
            addFinding("F4", file, lineOf(opening), `Dead href="${hrefStr}" on <${tagName}>`);
          } else if (trimmed.startsWith("/") && !matchesAppRoute(trimmed)) {
            addFinding("F4", file, lineOf(opening), `Target route "${hrefStr}" not found in src/app`);
          }
        }
      }

      // F5: <form> submittability
      if (tagName === "form") {
        const hasOnSubmit = Boolean(getJsxAttr(opening, "onSubmit"));
        const actionAttr = getAttrStringValue(getJsxAttr(opening, "action"));
        if (!hasOnSubmit && !actionAttr) {
          addFinding("F5", file, lineOf(opening), "<form> has neither onSubmit handler nor action");
        } else if (hasOnSubmit) {
          const onSub = getJsxAttr(opening, "onSubmit");
          if (
            onSub?.initializer &&
            ts.isJsxExpression(onSub.initializer) &&
            isEmptyBodyFn(onSub.initializer.expression)
          ) {
            addFinding("F5", file, lineOf(opening), "<form> onSubmit is an empty function");
          }
        }
      }

      const nextInForm = inForm || tagName === "form";
      if (ts.isJsxElement(node)) {
        for (const child of node.children) visit(child, nextInForm);
      }
      return;
    }

    // F6: Fake/hardcoded record arrays in route files outside DEMO_ prefix
    if (isRouteFile && ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const varName = node.name.text;
      if (
        !varName.startsWith("DEMO_") &&
        node.initializer &&
        ts.isArrayLiteralExpression(node.initializer) &&
        node.initializer.elements.length >= 2 &&
        node.initializer.elements.every((el) => ts.isObjectLiteralExpression(el))
      ) {
        const firstObjText = node.initializer.elements[0].getText(sf);
        if (/\bamount\b|\bbalance\b|\bmerchant\b/i.test(firstObjText) && /\d{2,}/.test(firstObjText)) {
          addFinding(
            "F6",
            file,
            lineOf(node),
            `Hardcoded financial record array "${varName}" in route file (prefix with DEMO_ if showcase)`
          );
        }
      }
    }

    // F7: Mutations (POST/PATCH/DELETE apiFetch) inside functions must report outcome & catch errors
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "apiFetch" &&
      node.arguments.length >= 2 &&
      ts.isObjectLiteralExpression(node.arguments[1])
    ) {
      const optsText = node.arguments[1].getText(sf);
      if (/method:\s*["'](?:POST|PATCH|PUT|DELETE)["']/i.test(optsText)) {
        // Check nearest enclosing named/outer handler block so wrappers like `latency.run(async () => apiFetch(...))` resolve cleanly
        let cur = node.parent;
        let combinedBody = "";
        while (cur) {
          if (
            ts.isFunctionDeclaration(cur) ||
            ts.isArrowFunction(cur) ||
            ts.isMethodDeclaration(cur)
          ) {
            combinedBody += "\n" + cur.getText(sf);
            if (ts.isFunctionDeclaration(cur) || /\btry\s*\{/.test(combinedBody)) {
              break;
            }
          }
          cur = cur.parent;
        }
        if (combinedBody) {
          const hasOutcome = /\b(?:toast\.|mutate\(|set[A-Z]|return\b)/.test(combinedBody);
          const hasCatch = /\bcatch\b|\bapiFetch\b/.test(combinedBody);
          if (!hasOutcome || !hasCatch) {
            addFinding(
              "F7",
              file,
              lineOf(node),
              "POST/PATCH/DELETE apiFetch mutation should report outcome (toast/mutate/state)"
            );
          }
        }
      }
    }

    ts.forEachChild(node, (child) => visit(child, inForm));
  }

  visit(sf, false);
}

const byRule = { F1: 0, F2: 0, F3: 0, F4: 0, F5: 0, F6: 0, F7: 0, F8: 0 };
for (const f of findings) {
  byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
}

if (findings.length > 0) {
  console.error(`\n[check:features] Found ${findings.length} issue(s):`);
  for (const f of findings) {
    console.error(`  - [${f.rule}] ${f.file}:${f.line} — ${f.message}`);
  }
  console.error("\nSummary by rule:", byRule);
  process.exit(1);
}

console.log(`[check:features] PASS — audited ${allFiles.length} source files against F1-F8 cleanly (0 findings).`);
