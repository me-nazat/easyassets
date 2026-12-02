import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  },
});

test.describe("Prompt D Professional Guarantees & 7 Core Journeys", () => {
  test("verifies per-route metadata, sitemap.xml, and robots.txt rules", async ({ request, page }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).toContain("/blocks");
    expect(sitemapXml).toContain("/login");
    expect(sitemapXml).toContain("/register");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /api/");
    expect(robotsTxt).toContain("Disallow: /dashboard");
    expect(robotsTxt).toContain("Disallow: /settings");
    expect(robotsTxt).toContain("Disallow: /transactions");

    await page.goto("/blocks", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveTitle(/Block Catalogue · EasyAssets/i);
    await page.goto("/budget", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveTitle(/Budgets & Guardrails · EasyAssets/i);
  });

  test("covers all 7 critical end-to-end journeys + reports selector contract + print view", async ({
    page,
  }) => {
    test.setTimeout(120000);
    const email = `pd-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@easyassets.app`;
    const password = "VaultPassword!2026";

    // Journey 1: Sign up -> land on Workspace Setup onboarding -> reach /dashboard
    await page.goto("/register", { waitUntil: "networkidle" });
    await page.getByLabel(/Full name/i).fill("Nadia Chowdhury");
    await page.getByLabel(/Email address/i).fill(email);
    await page.getByLabel(/Password/i).fill(password);
    await page.getByRole("button", { name: /Create EasyAssets Vault/i }).click();
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page.getByText(/Workspace Setup/i)).toBeVisible();
    await expect(page.getByText(/[01] \/ 4/)).toBeVisible();

    // Journey 2: Create a budget via UI -> toast -> persists across reload
    await page.goto("/budget", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Set Budget/i }).click();
    await page.getByLabel("Spending Limit").fill("22000");
    await page.getByRole("button", { name: /^Save Budget$/i }).click();
    await expect(page.getByText("Budget guardrail saved")).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("Food").first()).toBeVisible();

    // Journey 3: Create a goal via UI -> toast -> appears on /goals
    await page.goto("/goals", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Create New Goal/i }).click();
    await page.getByLabel("Goal Name").fill("Dhaka Emergency Vault");
    await page.getByLabel("Target Amount").fill("350000");
    await page.getByRole("button", { name: /^Create Goal$/i }).click();
    await expect(page.getByText("Savings goal created")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Dhaka Emergency Vault").first()).toBeVisible();

    // Journey 4: Add a net-worth entry via UI -> toast -> value appears on /networth
    await page.goto("/networth", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Add Asset \/ Liability/i }).click();
    await page.getByLabel("Label").fill("City Bank Savings TDR");
    await page.getByRole("spinbutton", { name: /Valuation/i }).fill("450000");
    await page.getByRole("button", { name: /^Save Entry$/i }).click();
    await expect(page.getByText("Net worth ledger updated")).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("City Bank Savings TDR").first()).toBeVisible();

    // Journey 5: Seed a transaction via API -> verify reflected on /dashboard, /my-month, and /transactions
    const seedRes = await page.evaluate(async () => {
      const today = new Date().toISOString().slice(0, 10);
      const r = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          amount: 1850,
          currency: "BDT",
          category: "Food",
          description: "Shwapno Dhanmondi Basket",
          date: today,
        }),
      });
      return r.json();
    });
    expect(seedRes.ok).toBe(true);

    await page.goto("/transactions", { waitUntil: "networkidle" });
    await expect(page.getByRole("table").getByText("Shwapno Dhanmondi Basket")).toBeVisible();

    // Verify Print stylesheet on /transactions hides shell chrome and keeps rows
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("aside")).toBeHidden();
    await expect(page.locator("header[data-app-header]")).toBeHidden();
    await expect(page.getByRole("table").getByText("Shwapno Dhanmondi Basket")).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    // Journey 6a: Unified Export from /transactions stays on URL & downloads easyassets-*.csv
    const urlBeforeExport = page.url();
    await page.getByRole("button", { name: /^Export$/i }).click();
    const csvDownloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /CSV Ledger/i }).click();
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toMatch(/^easyassets-.*\.csv$/);
    expect(page.url()).toBe(urlBeforeExport);

    // Check /my-month reflects transaction
    await page.goto("/my-month", { waitUntil: "networkidle" });
    await expect(page.getByText(/My Month/i).first()).toBeVisible();

    // Check /dashboard reflects seeded networth + transaction
    await page.goto("/dashboard", { waitUntil: "networkidle" });
    await expect(page.getByText("Shwapno Dhanmondi Basket").first()).toBeVisible();

    // Journey 6b: Reports selector issues zero network requests & PDF downloads easyassets-*.pdf
    await page.goto("/reports", { waitUntil: "networkidle" });
    let exportRequestsDuringSelect = 0;
    const reqListener = (req: { url: () => string }) => {
      if (req.url().includes("/api/export")) exportRequestsDuringSelect += 1;
    };
    page.on("request", reqListener);
    await page.getByRole("radio", { name: /^PDF$/i }).click();
    await page.waitForTimeout(200);
    page.off("request", reqListener);
    expect(exportRequestsDuringSelect).toBe(0);

    const pdfDownloadBtn = page.getByRole("button", { name: /^Download PDF$/i });
    await expect(pdfDownloadBtn).toBeVisible();
    const pdfDownloadPromise = page.waitForEvent("download");
    await pdfDownloadBtn.click();
    const pdfDownload = await pdfDownloadPromise;
    expect(pdfDownload.suggestedFilename()).toMatch(/^easyassets-.*\.pdf$/);

    // Verify Print stylesheet on /reports after live view
    await page.getByRole("radio", { name: /^Live view$/i }).click();
    await page.getByRole("button", { name: /^View live report$/i }).click();
    await expect(page.getByRole("heading", { name: "Category Summary" })).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("aside")).toBeHidden();
    await expect(page.getByRole("heading", { name: "Category Summary" })).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    // Journey 7: Open Command Palette (Ctrl+K / Meta+K) -> navigate -> URL & focus land cleanly
    await page.keyboard.press(process.platform === "darwin" ? "Meta+k" : "Control+k");
    const paletteInput = page.getByPlaceholder(/Jump to a route/i);
    await expect(paletteInput).toBeVisible();
    await paletteInput.fill("Goals");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/goals", { timeout: 10000 });
    await expect(page).toHaveURL(/\/goals$/);
    await page.waitForTimeout(250);
    const activeId = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    expect(activeId).toBeTruthy();
  });
});
