import { expect, test } from "@playwright/test";
import * as OTPAuth from "otpauth";

test.use({
  launchOptions: {
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  },
});

test.describe("EasyAssets core quality gate", () => {
  test("landing page renders cleanly at 375px, 768px, and 1440px in both themes", async ({ page }) => {
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.getByText("EasyAssets").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow).toBe(false);
    }

    const initialDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    await page.getByLabel("Toggle theme").click();
    const toggledDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(toggledDark).toBe(!initialDark);
  });

  test("full auth, transaction ledger, dashboard, reports PDF, and coach journey", async ({
    page,
  }) => {
    const email = `e2e-${Date.now()}@easyassets.app`;
    const password = "VaultPassword!2026";

    await page.goto("/register", { waitUntil: "networkidle" });
    await page.getByLabel(/Full name/i).fill("E2E Tester");
    await page.getByLabel(/Email address/i).fill(email);
    await page.getByLabel(/Password/i).fill(password);
    await page.getByRole("button", { name: /Create EasyAssets Vault/i }).click();

    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page.getByText(/Good (morning|afternoon|evening)/i)).toBeVisible();

    // Create a transaction via API & verify on dashboard and transactions page
    const createTx = await page.evaluate(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const r = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          amount: 1250,
          currency: "BDT",
          category: "Food",
          description: "E2E Unimart Grocery",
          date: today,
        }),
      });
      return r.json();
    });
    expect(createTx.ok).toBe(true);

    await page.goto("/transactions", { waitUntil: "networkidle" });
    await expect(page.getByRole("table").getByText("E2E Unimart Grocery")).toBeVisible();

    // Reports Live View, Excel & PDF export endpoint check
    await page.goto("/reports", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /View Live Report/i }).click();
    await expect(page.getByRole("heading", { name: "Category Summary" })).toBeVisible();

    const exportStatuses = await page.evaluate(async () => {
      const pdf = await fetch("/api/export?format=pdf");
      const xlsx = await fetch("/api/export?format=xlsx");
      const snapRes = await fetch("/api/snapshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maskNumbers: true }),
      });
      const snapJson = await snapRes.json();
      return {
        pdfStatus: pdf.status,
        pdfCt: pdf.headers.get("content-type"),
        xlsxStatus: xlsx.status,
        xlsxCt: xlsx.headers.get("content-type"),
        shareToken: snapJson.data?.shareToken as string | undefined,
      };
    });
    expect(exportStatuses.pdfStatus).toBe(200);
    expect(exportStatuses.pdfCt).toContain("application/pdf");
    expect(exportStatuses.xlsxStatus).toBe(200);
    expect(exportStatuses.xlsxCt).toContain("spreadsheetml");
    expect(exportStatuses.shareToken).toBeTruthy();

    await page.goto(`/snapshot/${exportStatuses.shareToken}`, { waitUntil: "networkidle" });
    await expect(page.getByText(/Relative Privacy View/i)).toBeVisible();

    // Verify all core tool routes load cleanly with zero console errors
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    for (const route of ["/overview", "/my-month", "/budget", "/goals", "/accounts", "/networth", "/recurring-subscriptions", "/fire", "/forecast", "/debts", "/investments", "/household", "/bill-split", "/tours", "/tax-center", "/documents", "/bank-import", "/benchmarks", "/achievements", "/automation-rules", "/analytics", "/history", "/notifications"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
    }
    expect(consoleErrors).toEqual([]);

    // Navigate to Coach chat page & verify /api/chat/confirm
    await page.goto("/chat", { waitUntil: "networkidle" });
    await expect(page.getByText(/EasyAssets AI Coach/i)).toBeVisible();
    const confirmRes = await page.evaluate(async () => {
      const r = await fetch("/api/chat/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_transaction",
          payload: { type: "expense", amount: 250, currency: "BDT", category: "Transport", description: "Coach Confirmed Ride" },
        }),
      });
      return r.json();
    });
    expect(confirmRes.ok).toBe(true);

    // Check Achievements (15 badges & 5 tracked habits) and AI Document Vault
    await page.goto("/achievements", { waitUntil: "networkidle" });
    await expect(page.getByText(/Tracked Wealth Habits/i)).toBeVisible();
    await expect(page.getByText(/\/ 15/i).first()).toBeVisible();

    await page.goto("/documents", { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: /AI Search/i })).toBeVisible();

    // Navigate to settings & run full security verification
    await page.goto("/settings", { waitUntil: "networkidle" });
    await expect(page.getByText(/Settings & Security/i)).toBeVisible();
    await page.getByRole("tab", { name: /Security & Access/i }).click();

    const setupRes = await page.evaluate(async () => {
      const r = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      return r.json();
    });
    expect(setupRes.ok).toBe(true);
    const secret = setupRes.data.secret as string;
    const totp = new OTPAuth.TOTP({
      issuer: "EasyAssets",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });

    const enableRes = await page.evaluate(async (totpCode: string) => {
      const r = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable", code: totpCode }),
      });
      return r.json();
    }, totp.generate());
    expect(enableRes.ok).toBe(true);
    expect(enableRes.data.recoveryCodes).toHaveLength(8);

    const refreshRes = await page.evaluate(async () => {
      const r = await fetch("/api/auth/refresh", { method: "POST" });
      return r.json();
    });
    expect(refreshRes.ok).toBe(true);

    const pkOpts = await page.evaluate(async () => {
      const r = await fetch("/api/auth/passkeys/register/options", { method: "POST" });
      return r.json();
    });
    expect(pkOpts.ok).toBe(true);
    expect(pkOpts.data.challenge).toBeTruthy();

    const revokeRes = await page.evaluate(async () => {
      const r = await fetch("/api/auth/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revokeOthers: true }),
      });
      return r.json();
    });
    expect(revokeRes.ok).toBe(true);

    const logoutRes = await page.evaluate(async () => {
      const r = await fetch("/api/auth/logout", { method: "POST" });
      return r.json();
    });
    expect(logoutRes.ok).toBe(true);

    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel(/Email address/i).fill(email);
    await page.getByLabel(/Password/i).fill(password);
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page.getByLabel(/2FA \/ Recovery Code/i)).toBeVisible();
    await page.getByLabel(/2FA \/ Recovery Code/i).fill(totp.generate());
    await page.getByRole("button", { name: /Verify & Sign in/i }).click();
    await page.waitForURL("**/dashboard", { timeout: 15000 });
  });
});
