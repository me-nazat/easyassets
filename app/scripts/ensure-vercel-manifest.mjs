import { copyFileSync, cpSync, existsSync, symlinkSync } from "node:fs";
import { join } from "node:path";

const cwd = process.cwd();
const nextDir = join(cwd, ".next");
const manifestPath = join(nextDir, "routes-manifest.json");
const deterministicPath = join(nextDir, "routes-manifest-deterministic.json");

if (existsSync(manifestPath) && !existsSync(deterministicPath)) {
  copyFileSync(manifestPath, deterministicPath);
  console.log("[postbuild] Generated routes-manifest-deterministic.json");
}

if (existsSync(nextDir) && process.env.VERCEL === "1") {
  const parentNext = join(cwd, "..", ".next");
  try {
    cpSync(nextDir, parentNext, { recursive: true });
    const parentModules = join(cwd, "..", "node_modules");
    if (!existsSync(parentModules)) {
      symlinkSync(join(cwd, "node_modules"), parentModules, "dir");
    }
    const parentPkg = join(cwd, "..", "package.json");
    if (!existsSync(parentPkg)) {
      symlinkSync(join(cwd, "package.json"), parentPkg, "file");
    }
    console.log("[postbuild] Synchronized .next artifact for Vercel deployment");
  } catch (err) {
    console.error("[postbuild] Vercel manifest sync failed:", err);
  }
}
