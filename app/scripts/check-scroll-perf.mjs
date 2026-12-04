import { spawn } from "node:child_process";
import net from "node:net";
import { chromium } from "playwright";

const ROUTES = [
  "/",
  "/dashboard",
  "/my-month",
  "/transactions",
  "/analytics",
  "/reports",
  "/budget",
  "/goals",
  "/networth",
];

const BUDGET = {
  medianMs: 20,
  p95Ms: 40,
  over50ms: 0,
  longestMs: 120,
};

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3099;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl, timeoutMs = 45_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server at ${baseUrl} did not become healthy within ${timeoutMs}ms`);
}

function summarizeDeltas(deltas) {
  if (!deltas.length) {
    return { medianMs: 16.7, p95Ms: 16.7, over32ms: 0, over50ms: 0, longestMs: 16.7, samples: 0 };
  }
  const sorted = [...deltas].sort((a, b) => a - b);
  const medianMs = sorted[Math.floor(sorted.length / 2)] ?? 16.7;
  const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 16.7;
  const longestMs = sorted[sorted.length - 1] ?? 16.7;
  const over32ms = deltas.filter((d) => d > 32).length;
  const over50ms = deltas.filter((d) => d > 50).length;
  return {
    medianMs: Number(medianMs.toFixed(2)),
    p95Ms: Number(p95Ms.toFixed(2)),
    over32ms,
    over50ms,
    longestMs: Number(longestMs.toFixed(2)),
    samples: deltas.length,
  };
}

async function launchHeadlessBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ headless: true, channel: "chrome" });
  }
}

async function main() {
  const urlArgIdx = process.argv.indexOf("--url");
  const externalUrl = urlArgIdx !== -1 ? process.argv[urlArgIdx + 1] : process.env.SCROLL_PERF_URL;

  let baseUrl = externalUrl;
  let serverProc = null;

  try {
    if (!baseUrl) {
      const port = await getFreePort();
      baseUrl = `http://localhost:${port}`;
      serverProc = spawn(
        process.execPath,
        ["./node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
        {
          cwd: process.cwd(),
          env: { ...process.env, PORT: String(port) },
          stdio: "ignore",
        }
      );
      await waitForHealth(baseUrl);
    }

    const browser = await launchHeadlessBrowser();
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();

      // Register throwaway probe account via API inside browser context so cookies persist cleanly
      const email = `scrollperf.${Date.now()}@easyassets.test`;
      await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
      const regResult = await page.evaluate(async (userEmail) => {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Scroll Perf Probe",
            email: userEmail,
            password: "ScrollPerf!2026Strong",
          }),
        });
        return { ok: res.ok, status: res.status };
      }, email);
      if (!regResult.ok) {
        console.warn(`[perf:scroll] Warning: throwaway registration returned ${regResult.status}`);
      }

      // Check landing page scroll architecture & anchors
      await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" }).catch(() => {});
      await page.waitForTimeout(450);

      const landingState = await page.evaluate(() => window.__EA_SCROLL_STATE__ ?? null);
      if (
        !landingState?.lenisActive ||
        landingState?.syncTouch !== false ||
        landingState?.autoRaf !== false ||
        landingState?.lerp !== 0.085 ||
        landingState?.wheelMultiplier !== 0.95 ||
        landingState?.touchMultiplier !== 1.5
      ) {
        throw new Error(`Landing Lenis contract mismatch: ${JSON.stringify(landingState)}`);
      }

      const anchorChecks = [];
      for (const anchorId of ["features", "how-it-works", "pricing", "numbers"]) {
        await page.click(`a[href="#${anchorId}"]`);
        await page.waitForTimeout(1050);
        const pos = await page.evaluate((id) => {
          const hdr = document.querySelector('[data-app-header="true"]') || document.querySelector("header");
          const target = document.getElementById(id);
          return {
            headerBottom: hdr ? hdr.getBoundingClientRect().bottom : 65,
            targetTop: target ? target.getBoundingClientRect().top : -999,
          };
        }, anchorId);
        const gap = Number((pos.targetTop - pos.headerBottom).toFixed(1));
        anchorChecks.push({ anchorId, path: "lenis-click", gap, headerBottom: pos.headerBottom, targetTop: pos.targetTop });
      }

      // Verify idle infinite animations on landing at rest (B.3.6 <= 1, Prompt A <= 2)
      const idleInfiniteAnims = await page.evaluate(() => {
        if (typeof document.getAnimations !== "function") return 0;
        return document.getAnimations().filter((a) => {
          if (a.playState !== "running") return false;
          const timing = a.effect?.getComputedTiming?.();
          return timing?.iterations === Infinity;
        }).length;
      });

      // Verify native programmatic scrollIntoView gap across sections
      await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" }).catch(() => {});
      await page.waitForTimeout(450);
      const nativePos = await page.evaluate(() => {
        const target = document.getElementById("features");
        target?.scrollIntoView({ behavior: "auto", block: "start" });
        const hdr = document.querySelector('[data-app-header="true"]') || document.querySelector("header");
        return {
          headerBottom: hdr ? hdr.getBoundingClientRect().bottom : 65,
          targetTop: target ? target.getBoundingClientRect().top : -999,
        };
      });
      anchorChecks.push({
        anchorId: "features",
        path: "native-scrollIntoView",
        gap: Number((nativePos.targetTop - nativePos.headerBottom).toFixed(1)),
        headerBottom: nativePos.headerBottom,
        targetTop: nativePos.targetTop,
      });

      const results = [];
      let dashboardAsideOk = true;
      let dashboardAsideHeight = 0;

      for (const route of ROUTES) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" }).catch(() => {});
        await page.waitForTimeout(600);
        // Align start of measurement cleanly to a quiet VSync boundary
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r(true)))
            )
        );

        if (route === "/dashboard") {
          const dashAudit = await page.evaluate(() => {
            const aside = document.querySelector("aside");
            const state = window.__EA_SCROLL_STATE__ ?? null;
            return {
              innerHeight: window.innerHeight,
              asideHeight: aside ? aside.getBoundingClientRect().height : 0,
              lenisActive: Boolean(state?.lenisActive),
              syncTouch: state?.syncTouch,
              lerp: state?.lerp,
              autoRaf: state?.autoRaf,
            };
          });
          dashboardAsideHeight = Math.round(dashAudit.asideHeight);
          if (
            Math.abs(dashAudit.asideHeight - dashAudit.innerHeight) > 1.5 ||
            !dashAudit.lenisActive ||
            dashAudit.syncTouch !== false ||
            dashAudit.autoRaf !== false ||
            dashAudit.lerp !== 0.085
          ) {
            dashboardAsideOk = false;
            console.error(`[perf:scroll] /dashboard invariant failure: ${JSON.stringify(dashAudit)}`);
          }
        }

        const deltas = await page.evaluate(async () => {
          const samples = [];
          let running = true;
          await new Promise((r) => requestAnimationFrame(() => r(true)));
          let prev = performance.now();

          const pump = (now) => {
            const dt = now - prev;
            prev = now;
            samples.push(dt);
            if (running) requestAnimationFrame(pump);
          };
          requestAnimationFrame(pump);

          for (let step = 0; step < 3; step += 1) {
            window.scrollBy({ top: 1800, behavior: "smooth" });
            await new Promise((r) => setTimeout(r, 500));
          }
          await new Promise((r) => setTimeout(r, 250));
          running = false;
          return samples;
        });

        const stats = summarizeDeltas(deltas);
        const pass =
          stats.medianMs <= BUDGET.medianMs &&
          stats.p95Ms <= BUDGET.p95Ms &&
          stats.over50ms <= BUDGET.over50ms &&
          stats.longestMs <= BUDGET.longestMs;

        results.push({ route, ...stats, pass });
      }

      console.log("\n=== Scroll Performance Table ===");
      console.log("Route                 | Median ms | P95 ms | >32ms | >50ms | Longest ms | Status");
      console.log("----------------------+-----------+--------+-------+-------+------------+-------");
      for (const r of results) {
        console.log(
          `${r.route.padEnd(21)} | ${String(r.medianMs).padStart(9)} | ${String(r.p95Ms).padStart(6)} | ${String(r.over32ms).padStart(5)} | ${String(r.over50ms).padStart(5)} | ${String(r.longestMs).padStart(10)} | ${r.pass ? "PASS" : "FAIL"}`
        );
      }

      console.log("\n=== Anchor Clearance Checks (target.top - headerBottom; target 16 +- 2px) ===");
      let anchorsOk = true;
      for (const a of anchorChecks) {
        const ok = Math.abs(a.gap - 16) <= 2;
        if (!ok) anchorsOk = false;
        console.log(
          `  #${a.anchorId.padEnd(14)} [${a.path}] -> gap=${a.gap}px (top=${a.targetTop.toFixed(1)}, header=${a.headerBottom.toFixed(1)}) ${ok ? "OK" : "OUT_OF_RANGE"}`
        );
      }
      console.log(`=== Landing Idle Infinite Animations: ${idleInfiniteAnims} (budget <= 1) ===`);
      console.log(`=== Dashboard Sidebar Height: ${dashboardAsideHeight}px (expected 900px +- 1.5px, OK=${dashboardAsideOk}) ===\n`);

      const allPass =
        results.every((r) => r.pass) &&
        dashboardAsideOk &&
        anchorsOk &&
        idleInfiniteAnims <= 1;
      if (!allPass) {
        process.exitCode = 1;
      }
    } finally {
      await browser.close();
    }
  } finally {
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGKILL");
    }
  }
  process.exit(process.exitCode ?? 0);
}

main().catch((err) => {
  console.error("[perf:scroll] Fatal error:", err);
  process.exit(1);
});
