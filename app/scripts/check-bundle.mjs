import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const NEXT_DIR = path.join(process.cwd(), ".next");

if (!fs.existsSync(NEXT_DIR)) {
  console.error("[check-bundle] Missing .next directory. Run `npm run build` first.");
  process.exit(1);
}

const buildManifestPath = path.join(NEXT_DIR, "build-manifest.json");
if (!fs.existsSync(buildManifestPath)) {
  console.error("[check-bundle] Missing .next/build-manifest.json.");
  process.exit(1);
}

const buildManifest = JSON.parse(fs.readFileSync(buildManifestPath, "utf8"));
const rootFiles = new Set([
  ...(buildManifest.polyfillFiles ?? []),
  ...(buildManifest.rootMainFiles ?? []),
]);

function getGzipSize(relFile) {
  const abs = path.join(NEXT_DIR, relFile);
  if (!fs.existsSync(abs)) return 0;
  return zlib.gzipSync(fs.readFileSync(abs)).length;
}

const ROUTE_TARGETS = [
  {
    name: "/",
    html: path.join(NEXT_DIR, "server/app/index.html"),
    routeBudgetKb: 185,
  },
  {
    name: "/dashboard",
    html: path.join(NEXT_DIR, "server/app/dashboard.html"),
    routeBudgetKb: 220,
  },
  {
    name: "/transactions",
    html: path.join(NEXT_DIR, "server/app/transactions.html"),
    routeBudgetKb: 200,
  },
  {
    name: "/reports",
    html: path.join(NEXT_DIR, "server/app/reports.html"),
    routeBudgetKb: 200,
  },
];

let rootFrameworkGz = 0;
for (const f of rootFiles) {
  rootFrameworkGz += getGzipSize(f);
}

console.log(
  `[check-bundle] Shared React 19 + Next 16 runtime + polyfills: ${(rootFrameworkGz / 1024).toFixed(1)} kB gzip`
);

let failed = false;

for (const target of ROUTE_TARGETS) {
  if (!fs.existsSync(target.html)) {
    console.error(`[check-bundle] Missing pre-rendered HTML for ${target.name}: ${target.html}`);
    failed = true;
    continue;
  }
  const html = fs.readFileSync(target.html, "utf8");
  const scriptPaths = [
    ...new Set(html.match(/\/_next\/static\/chunks\/[^"'\s]+\.js/g) ?? []),
  ].map((s) => s.replace(/^\/_next\//, ""));

  let routeOnlyGz = 0;
  for (const rel of scriptPaths) {
    if (rootFiles.has(rel)) continue;
    routeOnlyGz += getGzipSize(rel);
  }
  const totalWithRootGz = routeOnlyGz + rootFrameworkGz;
  const routeKb = routeOnlyGz / 1024;
  const totalKb = totalWithRootGz / 1024;
  const status = routeKb <= target.routeBudgetKb ? "OK" : "FAIL";
  console.log(
    `[check-bundle] ${target.name.padEnd(14)} route-JS: ${routeKb.toFixed(1)} kB gz (budget <= ${target.routeBudgetKb} kB) | with-runtime: ${totalKb.toFixed(1)} kB gz [${status}]`
  );
  if (routeKb > target.routeBudgetKb) {
    failed = true;
  }
}

// Verify heavy export & server-only secret identifiers never leak into any client JS chunk
const staticChunksDir = path.join(NEXT_DIR, "static/chunks");
const FORBIDDEN_CLIENT_TOKENS = [
  "jspdf",
  "jspdf-autotable",
  "exceljs",
  "TURSO_AUTH_TOKEN",
  "JWT_SECRET",
  "ENCRYPTION_MASTER_KEY",
  "GEMINI_API_KEY",
  "OPENROUTER_API_KEY",
];

function walkJsFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...walkJsFiles(full));
    else if (e.isFile() && e.name.endsWith(".js")) files.push(full);
  }
  return files;
}

const jsFiles = walkJsFiles(staticChunksDir);
const hits = [];
for (const file of jsFiles) {
  const content = fs.readFileSync(file, "utf8");
  for (const token of FORBIDDEN_CLIENT_TOKENS) {
    if (content.includes(token)) {
      hits.push({ file: path.relative(NEXT_DIR, file), token });
    }
  }
}

if (hits.length > 0) {
  console.error("[check-bundle] Forbidden library or secret string found in client chunks:", hits);
  failed = true;
} else {
  console.log(
    `[check-bundle] Verified 0 occurrences of [${FORBIDDEN_CLIENT_TOKENS.join(", ")}] across ${jsFiles.length} client JS chunks.`
  );
}

if (failed) {
  process.exit(1);
}
