import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  hasRecognisableOutcome,
  INTERACTION_OUTCOMES,
  isPlaceholderCopy,
  isValidHref,
  type InteractionOutcome,
} from "@/lib/interaction";

describe("Interaction Contract & Outcome Taxonomy", () => {
  it("defines the seven canonical interaction outcomes cleanly", () => {
    const expected: InteractionOutcome[] = [
      "navigate",
      "mutate",
      "toggle",
      "reveal",
      "download",
      "copy",
      "dismiss",
    ];
    expect(INTERACTION_OUTCOMES).toEqual(expected);
  });

  it("identifies handlers producing valid interaction outcomes and flags silent no-ops", () => {
    expect(hasRecognisableOutcome("() => setOpen(true)")).toBe(true);
    expect(hasRecognisableOutcome("() => router.push('/transactions')")).toBe(true);
    expect(hasRecognisableOutcome("() => void downloadExport({ format: 'pdf' })")).toBe(true);
    expect(hasRecognisableOutcome("() => navigator.clipboard.writeText(snippet)")).toBe(true);
    expect(hasRecognisableOutcome("() => {}")).toBe(false);
  });

  it("flags placeholder strings cleanly without false-positives on product copy", () => {
    expect(isPlaceholderCopy("TODO: wire button")).toBe(true);
    expect(isPlaceholderCopy("Coming soon in v2")).toBe(true);
    expect(isPlaceholderCopy("Lorem ipsum dolor")).toBe(true);
    expect(isPlaceholderCopy("Consolidated Net Worth in BDT")).toBe(false);
  });

  it("rejects dead anchors and allows valid route or external links", () => {
    expect(isValidHref("#")).toBe(false);
    expect(isValidHref("")).toBe(false);
    expect(isValidHref("javascript:void(0)")).toBe(false);
    expect(isValidHref("/dashboard")).toBe(true);
    expect(isValidHref("https://easyassets.app")).toBe(true);
  });

  it("passes check-features.mjs cleanly on main repo and catches synthetic F1-F8 breaches", () => {
    const appDir = process.cwd();
    const okOut = execFileSync(process.execPath, ["scripts/check-features.mjs"], {
      cwd: appDir,
      encoding: "utf8",
    });
    expect(okOut).toContain("PASS");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "feature-lint-neg-"));
    try {
      fs.mkdirSync(path.join(tmpRoot, "src", "app", "sample"), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, "src", "components", "blocks"), { recursive: true });
      fs.writeFileSync(
        path.join(tmpRoot, "src", "components", "blocks", "draft-block.meta.ts"),
        `export const draftMeta = { id: "draft-block", status: "planned" };\n`,
        "utf8"
      );
      fs.writeFileSync(
        path.join(tmpRoot, "src", "app", "sample", "page.tsx"),
        `"use client";
import Link from "next/link";
import { DraftBlock } from "@/components/blocks/draft-block";
const MOCK_LEDGER = [{ amount: 2500, merchant: "Test" }, { amount: 1200, merchant: "Cafe" }];
export default function BadSamplePage() {
  async function silentPost() {
    await apiFetch("/api/budgets", { method: "POST" });
  }
  return (
    <div>
      <button>Outside Bare Button</button>
      <button onClick={() => {}}>Noop</button>
      <form>
        <p>TODO: coming soon</p>
        <Link href="/nonexistent-route-xyz">Broken Link</Link>
        <span onClick={() => void silentPost()}>{MOCK_LEDGER.length}</span>
        <DraftBlock />
      </form>
    </div>
  );
}
`,
        "utf8"
      );

      let failed = false;
      let errOutput = "";
      try {
        execFileSync(process.execPath, ["scripts/check-features.mjs", tmpRoot], {
          cwd: appDir,
          encoding: "utf8",
          stdio: "pipe",
        });
      } catch (err: unknown) {
        failed = true;
        const e = err as { stdout?: string; stderr?: string };
        errOutput = `${e.stdout ?? ""}\n${e.stderr ?? ""}`;
      }

      expect(failed).toBe(true);
      for (const code of ["[F1]", "[F2]", "[F3]", "[F4]", "[F5]", "[F6]", "[F7]", "[F8]"]) {
        expect(errOutput).toContain(code);
      }
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
