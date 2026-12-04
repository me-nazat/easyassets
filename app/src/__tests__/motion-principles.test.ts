import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MOTION_DURATION_TIERS, PRINCIPLES, PRINCIPLE_BY_KEY, principle } from "@/lib/motion/principles";
import { PRINCIPLE_SUPPRESSION_BY_KEY } from "@/lib/motion/suppression";
import {
  AMBIENT_ANIMATIONS,
  AMBIENT_ALLOWED_FILES,
  MAX_ACTIVE_AMBIENT_IN_VIEWPORT,
} from "@/lib/motion/ambient";
import {
  DEFAULT_FREQUENCY_THRESHOLD,
  getFrequency,
  registerFrequency,
  resetFrequency,
  setForceHighFrequencyOverride,
} from "@/lib/motion/frequency";

const EXPECTED_RULES: Record<number, { name: string; rule: string }> = {
  1: { name: "Exaggeration", rule: "Push it further than real life. A wrong passcode shakes the whole lock." },
  2: { name: "Origin awareness", rule: "Stuff should grow out of whatever you tapped, not pop in from nowhere." },
  3: { name: "Staggering", rule: "Bring things in one after another, not all at once." },
  4: { name: "Squash and stretch", rule: "Let it squish and stretch so it feels soft, not stiff." },
  5: { name: "Rubber banding", rule: "Pull past the end and it stretches, then springs back." },
  6: { name: "Doherty threshold", rule: "Answer in under 400 ms or it feels like you're waiting." },
  7: { name: "Anticipation", rule: "A little wind-up first tells you what's about to happen." },
  8: { name: "Fitts's law", rule: "Bigger and closer is faster to hit. Put the button near the cursor." },
  9: { name: "Slow in, slow out", rule: "Nothing real starts or stops instantly. Ease in, ease out." },
  10: { name: "Hick's law", rule: "Fewer choices, faster picks. A short menu gets tapped quicker." },
  11: { name: "Follow-through", rule: "The details keep moving a beat after the main thing stops." },
  12: { name: "Arcs", rule: "Real things move in curves, not straight lines." },
  13: { name: "Von Restorff effect", rule: "The one that looks different gets noticed. Make your pick stand out." },
  14: { name: "Timing", rule: "Too slow feels laggy, too fast feels jumpy. Keep it under 300 ms." },
  15: { name: "Interruptible motion", rule: "Let people change their mind mid-animation. A tap reverses it." },
  16: { name: "Secondary action", rule: "A small extra motion backs up the main one. The heart bursts." },
  17: { name: "Solid drawing", rule: "Give flat UI some depth. The cover tilts toward your cursor." },
  18: { name: "Frequency of use", rule: "If people do it 50 times a day, skip the animation." },
  19: {
    name: "Peak-end rule",
    rule: "People judge the experience by its most intense moment and its ending, not by the average.",
  },
};

describe("Motion Principles Registry & Enforcement", () => {
  it("contains all 19 principles 1..19 with verbatim rules, rationales, and suppression guards", () => {
    expect(PRINCIPLES).toHaveLength(19);
    const seenKeys = new Set<string>();

    PRINCIPLES.forEach((p, idx) => {
      const expected = EXPECTED_RULES[idx + 1];
      expect(p.id).toBe(idx + 1);
      expect(p.name).toBe(expected.name);
      expect(p.rule).toBe(expected.rule);
      expect(p.rationale.trim().length).toBeGreaterThan(20);
      expect(p.appliesTo.length).toBeGreaterThanOrEqual(1);
      expect(p.forbiddenWhen.length).toBeGreaterThanOrEqual(1);
      expect(PRINCIPLE_BY_KEY[p.key]).toBe(p);
      expect(principle(p.key)).toBe(p);
      expect(PRINCIPLE_SUPPRESSION_BY_KEY[p.key]).toEqual(p.forbiddenWhen);
      expect(seenKeys.has(p.key)).toBe(false);
      seenKeys.add(p.key);
    });

    expect(() => principle("nonexistent-principle")).toThrow();
  });

  it("enforces core measurable thresholds matching check-motion.mjs", () => {
    expect(MOTION_DURATION_TIERS.micro).toEqual({ minMs: 100, maxMs: 220 });
    expect(MOTION_DURATION_TIERS.controlPanel).toEqual({ minMs: 240, maxMs: 450 });
    expect(MOTION_DURATION_TIERS.reveal).toEqual({ minMs: 600, maxMs: 1000 });
    expect(MOTION_DURATION_TIERS.heroChart).toEqual({ minMs: 600, maxMs: 1500 });
    expect(principle("timing").tokens.maxDurationMs).toBeLessThanOrEqual(450);
    expect(principle("doherty-threshold").tokens.maxDurationMs).toBeLessThanOrEqual(400);
    expect(principle("staggering").verify.value).toBeLessThanOrEqual(90);
    expect(principle("staggering").tokens.staggerTotalMs).toBeLessThanOrEqual(1000);
    expect(principle("hicks-law").verify.value).toBeLessThanOrEqual(9);
    expect(principle("fittss-law").verify.value).toBeGreaterThanOrEqual(44);
    expect(principle("frequency-of-use").verify.value).toBe(DEFAULT_FREQUENCY_THRESHOLD);
    expect(AMBIENT_ANIMATIONS.length).toBeLessThanOrEqual(6);
    expect(AMBIENT_ALLOWED_FILES.size).toBe(AMBIENT_ANIMATIONS.length);
    expect(MAX_ACTIVE_AMBIENT_IN_VIEWPORT).toBeLessThanOrEqual(4);
  });

  it("tracks rolling action frequency cleanly and activates bypass override", () => {
    resetFrequency("test:quick-add");
    expect(getFrequency("test:quick-add")).toBe(0);

    for (let i = 1; i <= 20; i += 1) {
      expect(registerFrequency("test:quick-add")).toBe(i);
    }
    expect(getFrequency("test:quick-add")).toBe(20);

    setForceHighFrequencyOverride(true);
    expect(getFrequency("test:unseen")).toBe(DEFAULT_FREQUENCY_THRESHOLD);
    setForceHighFrequencyOverride(false);
    resetFrequency("test:quick-add");
  });

  it("passes check-motion.mjs with 0 violations and catches deliberate M1/M2/M8 breaches", () => {
    const appDir = process.cwd();
    const out = execFileSync(process.execPath, ["scripts/check-motion.mjs"], {
      cwd: appDir,
      encoding: "utf8",
    });
    expect(out).toContain("0 violation(s)");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "motion-lint-neg-"));
    try {
      const badFile = path.join(tmpRoot, "BadMotionComponent.tsx");
      fs.writeFileSync(
        badFile,
        `"use client";
import { motion } from "framer-motion";
export function BadMotionComponent() {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.9, ease: "linear", repeat: Infinity }}
    />
  );
}
`,
        "utf8"
      );

      let failed = false;
      let errOutput = "";
      try {
        execFileSync(process.execPath, ["scripts/check-motion.mjs", "--root", tmpRoot], {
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
      expect(errOutput).toContain("[M1]");
      expect(errOutput).toContain("[M2]");
      expect(errOutput).toContain("[M4]");
      expect(errOutput).toContain("[M8]");
      expect(errOutput).toContain("[M9]");
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
