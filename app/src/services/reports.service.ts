import type ExcelJS from "exceljs";
import { convertCurrencyAmount, formatCurrency } from "@/lib/currency";
import { getMonthBounds, toMonthKey } from "@/lib/dateUtils";
import { prepareCategoryDonutSeries } from "@/lib/chart-format";
import { CHART_SERIES_PRINT_RGB, hashCategorySlot } from "@/lib/design-tokens";
import { deriveBudgetWaterfallData } from "@/lib/diagram-data";
import { getUsdExchangeRates } from "@/lib/rates";
import { listBudgetsForUser } from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";

export type ReportTopic = "summary" | "budget" | "expenses" | "income";

export interface ReportFilterOptions {
  topic?: ReportTopic;
  startDate?: string;
  endDate?: string;
  categories?: string[];
  chartSnapshotPng?: string;
}

export interface BuiltReportPayload {
  topic: ReportTopic;
  currency: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  kpis: {
    totalIncome: number;
    totalExpense: number;
    netCashFlow: number;
    savingsRate: number;
    transactionCount: number;
  };
  categories: Array<{ category: string; amount: number; sharePct: number }>;
  budgets: Array<{ category: string; limit: number; spent: number; utilizationPct: number }>;
  transactions: Array<{
    date: string;
    type: "expense" | "earning" | "transfer";
    category: string;
    description: string;
    amount: number;
    originalAmount: number;
    originalCurrency: string;
  }>;
}

export async function buildFilteredReportData(
  userId: number,
  baseCurrency: string,
  options: ReportFilterOptions = {}
): Promise<BuiltReportPayload> {
  const topic: ReportTopic = options.topic ?? "summary";
  const curMonth = toMonthKey();
  const bounds = getMonthBounds(curMonth);
  const startDate = options.startDate || bounds.start;
  const endDate = options.endDate || bounds.end;
  const categorySet =
    options.categories && options.categories.length > 0
      ? new Set(options.categories.map((c) => c.toLowerCase()))
      : null;

  const [yStr, mStr] = startDate.slice(0, 7).split("-");
  const [{ rates }, allTxs, budgetsRaw] = await Promise.all([
    getUsdExchangeRates(),
    listTransactionsForUser(userId, { startDate, endDate, limit: 1500 }),
    listBudgetsForUser(userId, Number(mStr), Number(yStr)),
  ]);

  const toBase = (major: number, cur: string) =>
    Math.round(convertCurrencyAmount(major, cur, baseCurrency, rates) * 100) / 100;

  const filtered = allTxs.filter((tx) => {
    if (categorySet && !categorySet.has(tx.category.toLowerCase())) return false;
    if (topic === "expenses" && tx.type !== "expense") return false;
    if (topic === "income" && tx.type !== "earning") return false;
    return true;
  });

  const transactions = filtered.map((tx) => ({
    date: tx.date,
    type: tx.type,
    category: tx.category,
    description: tx.description || tx.category,
    amount: toBase(tx.amountMajor, tx.currency),
    originalAmount: tx.amountMajor,
    originalCurrency: tx.currency,
  }));

  const totalIncome = transactions
    .filter((t) => t.type === "earning")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const netCashFlow = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 1000) / 10 : 0;

  const byCat = new Map<string, number>();
  const denomSource = topic === "income" ? totalIncome : totalExpense;
  for (const tx of transactions) {
    if (topic === "income" && tx.type !== "earning") continue;
    if (topic !== "income" && tx.type !== "expense") continue;
    byCat.set(tx.category, (byCat.get(tx.category) ?? 0) + tx.amount);
  }

  const categories = [...byCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
      sharePct: denomSource > 0 ? Math.round((amount / denomSource) * 1000) / 10 : 0,
    }));

  const budgets = budgetsRaw
    .filter((b) => !categorySet || categorySet.has(b.category.toLowerCase()))
    .map((b) => {
      const limit = toBase(b.limitMinor / 100, b.currency);
      const spent = byCat.get(b.category) ?? 0;
      return {
        category: b.category,
        limit,
        spent,
        utilizationPct: limit > 0 ? Math.round((spent / limit) * 100) : 0,
      };
    });

  return {
    topic,
    currency: baseCurrency,
    startDate,
    endDate,
    generatedAt: new Date().toISOString().slice(0, 10),
    kpis: {
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpense: Math.round(totalExpense * 100) / 100,
      netCashFlow: Math.round(netCashFlow * 100) / 100,
      savingsRate,
      transactionCount: transactions.length,
    },
    categories,
    budgets,
    transactions,
  };
}

export async function generateCsvExport(
  userId: number,
  currency = "BDT",
  options: ReportFilterOptions = {}
): Promise<string> {
  const report = await buildFilteredReportData(userId, currency, options);
  const header = `Date,Type,Category,Amount (${report.currency}),Original Amount,Original Currency,Description`;
  const rows = report.transactions.map((t) => {
    const safeDesc = `"${t.description.replace(/"/g, '""')}"`;
    return `${t.date},${t.type},${t.category},${t.amount.toFixed(2)},${t.originalAmount.toFixed(2)},${t.originalCurrency},${safeDesc}`;
  });
  return [header, ...rows].join("\n");
}

export async function generateExcelReport(
  userId: number,
  currency = "BDT",
  options: ReportFilterOptions = {}
): Promise<Uint8Array> {
  const { default: ExcelJSRuntime } = await import("exceljs");
  const report = await buildFilteredReportData(userId, currency, options);
  const workbook = new ExcelJSRuntime.Workbook();
  workbook.creator = "EasyAssets";
  workbook.created = new Date();

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF136DEC" } },
  };

  // Sheet 1: Summary
  const summarySheet = workbook.addWorksheet("Summary", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  summarySheet.columns = [
    { header: "Metric", key: "metric", width: 28 },
    { header: `Value (${report.currency})`, key: "value", width: 24 },
  ];
  summarySheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle;
  });
  summarySheet.addRows([
    { metric: "Report Topic", value: report.topic.toUpperCase() },
    { metric: "Period", value: `${report.startDate} to ${report.endDate}` },
    { metric: "Base Currency", value: report.currency },
    { metric: "Total Income", value: report.kpis.totalIncome },
    { metric: "Total Expenses", value: report.kpis.totalExpense },
    { metric: "Net Cash Flow", value: report.kpis.netCashFlow },
    { metric: "Savings Rate (%)", value: `${report.kpis.savingsRate}%` },
    { metric: "Transactions Included", value: report.kpis.transactionCount },
  ]);

  // Sheet 2: Category Breakdown
  const catSheet = workbook.addWorksheet("Category Breakdown", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  catSheet.columns = [
    { header: "Category", key: "category", width: 24 },
    { header: `Total (${report.currency})`, key: "amount", width: 20, style: { numFmt: "#,##0.00" } },
    { header: "Share (%)", key: "sharePct", width: 14 },
  ];
  catSheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle;
  });
  catSheet.autoFilter = "A1:C1";
  for (const c of report.categories) {
    catSheet.addRow(c);
  }

  // Sheet 3: Transactions
  const txSheet = workbook.addWorksheet("Transactions", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  txSheet.columns = [
    { header: "Date", key: "date", width: 14 },
    { header: "Type", key: "type", width: 12 },
    { header: "Category", key: "category", width: 18 },
    { header: `Amount (${report.currency})`, key: "amount", width: 18, style: { numFmt: "#,##0.00" } },
    { header: "Original Currency", key: "originalCurrency", width: 16 },
    { header: "Description", key: "description", width: 42 },
  ];
  txSheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle;
  });
  txSheet.autoFilter = "A1:F1";
  for (const tx of report.transactions) {
    txSheet.addRow(tx);
  }

  // Sheet 4: Embedded 2x Visual Charts snapshot + Category Parity
  const visualSheet = workbook.addWorksheet("Visual Charts");
  visualSheet.columns = [
    { header: "Category / Chart View", key: "label", width: 28 },
    { header: `Amount (${report.currency})`, key: "amount", width: 22 },
    { header: "Share (%)", key: "share", width: 14 },
  ];
  visualSheet.getRow(1).eachCell((cell) => {
    cell.style = headerStyle;
  });
  const topSlices = prepareCategoryDonutSeries(
    report.categories.map((c) => ({ category: c.category, amount: c.amount, share: c.sharePct })),
    5
  );
  topSlices.forEach((s) => {
    visualSheet.addRow({ label: s.category, amount: s.amount, share: `${s.share}%` });
  });

  if (options.chartSnapshotPng?.startsWith("data:image/png;base64,")) {
    const rawBase64 = options.chartSnapshotPng.replace(/^data:image\/png;base64,/, "");
    if (rawBase64.length > 0) {
      const imageId = workbook.addImage({ base64: rawBase64, extension: "png" });
      visualSheet.addImage(imageId, {
        tl: { col: 0, row: Math.max(8, topSlices.length + 3) },
        ext: { width: 800, height: 360 },
      });
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export async function generatePdfReport(
  userId: number,
  currency: string,
  options: ReportFilterOptions = {}
): Promise<Uint8Array> {
  const [{ jsPDF }, { default: autoTable }, report] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    buildFilteredReportData(userId, currency, options),
  ]);
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Branded Header Banner (warm espresso + gold, print-safe)
  doc.setFillColor(20, 17, 12);
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setFillColor(194, 155, 75);
  doc.roundedRect(40, 22, 34, 34, 6, 6, "F");
  doc.setTextColor(28, 26, 21);
  doc.setFontSize(15);
  doc.text("EA", 47, 44);
  doc.setFontSize(18);
  doc.setTextColor(243, 238, 226);
  doc.text("EasyAssets Financial Report", 86, 39);
  doc.setFontSize(9.5);
  doc.setTextColor(190, 178, 155);
  doc.text(
    `Topic: ${report.topic.toUpperCase()}  |  Period: ${report.startDate} to ${report.endDate}  |  Generated: ${report.generatedAt}  |  Currency: ${report.currency}`,
    86,
    57
  );

  const formatPdfMoney = (val: number, cur: string, opts?: { compact?: boolean; showSign?: boolean }) =>
    formatCurrency(val, cur, opts)
      .replace(/৳/g, "BDT ")
      .replace(/₹/g, "INR ")
      .replace(/¥/g, "JPY ")
      .replace(/د\.إ/g, "AED ");

  // Summary Table
  autoTable(doc, {
    startY: 102,
    head: [["Summary Metric", `Amount (${report.currency})`, "Notes"]],
    body: [
      ["Total Income", formatPdfMoney(report.kpis.totalIncome, report.currency), "Verified period inflows"],
      ["Total Expenses", formatPdfMoney(report.kpis.totalExpense, report.currency), "Tracked outflows"],
      ["Net Cash Flow", formatPdfMoney(report.kpis.netCashFlow, report.currency, { showSign: true }), `${report.kpis.savingsRate}% savings rate`],
      ["Transactions Count", String(report.kpis.transactionCount), "Matching filter criteria"],
    ],
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [143, 107, 38], textColor: [255, 254, 250] },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;

  // Solid opaque background chart panel (2x high-DPI PNG snapshot or crisp vector Donut + Waterfall fallback)
  const chartTopY = afterSummaryY + 14;
  const chartBoxW = pageWidth - 80;
  let embedded2xOk = false;
  let afterChartY = chartTopY + 168;

  if (options.chartSnapshotPng?.startsWith("data:image/png;base64,")) {
    try {
      const imgHeight = Math.round((chartBoxW * 720) / 1600);
      doc.setFillColor(251, 248, 241);
      doc.setDrawColor(232, 226, 214);
      doc.setLineWidth(0.75);
      doc.roundedRect(40, chartTopY, chartBoxW, imgHeight + 8, 8, 8, "FD");
      doc.addImage(options.chartSnapshotPng, "PNG", 44, chartTopY + 4, chartBoxW - 8, imgHeight);
      afterChartY = chartTopY + imgHeight + 10;
      embedded2xOk = true;
    } catch {
      embedded2xOk = false;
    }
  }

  if (!embedded2xOk) {
    const chartBoxH = 168;
    doc.setFillColor(251, 248, 241);
    doc.setDrawColor(232, 226, 214);
    doc.setLineWidth(0.75);
    doc.roundedRect(40, chartTopY, chartBoxW, chartBoxH, 8, 8, "FD");

    // Left sub-panel: Cash-Flow & Budget Waterfall Bridge
    doc.setFontSize(9.5);
    doc.setTextColor(28, 26, 21);
    doc.text(
      report.budgets.length > 0 ? "Cash-Flow & Budget Waterfall" : "Cash Flow Snapshot",
      54,
      chartTopY + 18
    );

    const wfData =
      report.budgets.length > 0
        ? deriveBudgetWaterfallData({
            monthlyIncome: Math.max(report.kpis.totalIncome, report.kpis.totalExpense),
            budgets: report.budgets.map((b) => ({
              category: b.category,
              limit: b.limit,
              spent: b.spent,
            })),
          })
        : null;

    if (wfData && !wfData.isEmpty && wfData.steps.length >= 2) {
      const steps = wfData.steps.slice(0, 6);
      const vals = steps.flatMap((s) => [0, s.baselineStart, s.baselineEnd]);
      const minV = Math.min(0, ...vals);
      const maxV = Math.max(100, ...vals);
      const span = Math.max(1, maxV - minV);
      const plotL = 54;
      const plotW = chartBoxW / 2 - 28;
      const plotTop = chartTopY + 34;
      const plotBot = chartTopY + chartBoxH - 28;
      const plotH = plotBot - plotTop;
      const mapY = (v: number) => plotBot - ((v - minV) / span) * plotH;
      const stepW = plotW / steps.length;
      const barW = Math.min(24, stepW * 0.56);

      // Baseline 0 hairline
      doc.setDrawColor(220, 212, 198);
      doc.setLineWidth(0.7);
      doc.line(plotL, mapY(0), plotL + plotW, mapY(0));

      steps.forEach((step, idx) => {
        const cx = plotL + idx * stepW + stepW / 2;
        const bx = cx - barW / 2;
        const y1 = mapY(step.baselineStart);
        const y2 = mapY(step.baselineEnd);
        const yTop = Math.min(y1, y2);
        const barH = Math.max(3, Math.abs(y2 - y1));

        const rgb: readonly [number, number, number] =
          step.kind === "income"
            ? [46, 107, 79]
            : step.kind === "net"
              ? [143, 107, 38]
              : step.kind === "overspent"
                ? [138, 75, 42]
                : CHART_SERIES_PRINT_RGB[hashCategorySlot(step.label)] ?? [143, 107, 38];

        if (idx + 1 < steps.length) {
          const nextCx = plotL + (idx + 1) * stepW + stepW / 2;
          doc.setDrawColor(190, 180, 160);
          doc.setLineWidth(1.2);
          doc.line(bx + barW, y2, nextCx - barW / 2, y2);
        }

        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.roundedRect(bx, yTop, barW, barH, 2, 2, "F");

        doc.setFontSize(6.5);
        doc.setTextColor(107, 100, 87);
        doc.text(step.label.slice(0, 7), cx, chartTopY + chartBoxH - 12, { align: "center" });
      });
    } else {
      const flowMax = Math.max(1, report.kpis.totalIncome, report.kpis.totalExpense, Math.abs(report.kpis.netCashFlow));
      const barAreaW = chartBoxW / 2 - 110;
      const flowBars: Array<{ label: string; value: number; rgb: readonly [number, number, number] }> = [
        { label: "Income", value: report.kpis.totalIncome, rgb: [46, 107, 79] },
        { label: "Expense", value: report.kpis.totalExpense, rgb: [138, 75, 42] },
        {
          label: "Net",
          value: Math.abs(report.kpis.netCashFlow),
          rgb: report.kpis.netCashFlow >= 0 ? [143, 107, 38] : [138, 75, 42],
        },
      ];
      flowBars.forEach((b, idx) => {
        const rowY = chartTopY + 38 + idx * 36;
        doc.setFontSize(8);
        doc.setTextColor(107, 100, 87);
        doc.text(b.label, 54, rowY + 10);

        doc.setFillColor(240, 235, 225);
        doc.roundedRect(102, rowY, barAreaW, 14, 3, 3, "F");

        const w = Math.max(2, (b.value / flowMax) * barAreaW);
        doc.setFillColor(b.rgb[0], b.rgb[1], b.rgb[2]);
        doc.roundedRect(102, rowY, w, 14, 3, 3, "F");

        doc.setTextColor(28, 26, 21);
        doc.text(formatPdfMoney(b.value, report.currency, { compact: true }), 108 + barAreaW, rowY + 10);
      });
    }

    // Right sub-panel: Vector Category Allocation Donut (Top-5 + Other parity)
    const rightX = 40 + chartBoxW / 2 + 12;
    doc.setFontSize(9.5);
    doc.setTextColor(28, 26, 21);
    doc.text("Category Allocation Donut", rightX, chartTopY + 18);

    const topCats = prepareCategoryDonutSeries(
      report.categories.map((c) => ({
        category: c.category,
        amount: c.amount,
        share: c.sharePct,
      })),
      5
    );
    if (topCats.length > 0) {
      const stackTotal = Math.max(1, topCats.reduce((s, c) => s + c.amount, 0));
      const dCx = rightX + 46;
      const dCy = chartTopY + 94;
      const outerR = 40;
      const innerR = 23;
      let startAngle = -Math.PI / 2;

      topCats.forEach((cat, idx) => {
        const rgb: readonly [number, number, number] =
          cat.category === "Other"
            ? [150, 140, 122]
            : CHART_SERIES_PRINT_RGB[hashCategorySlot(cat.category)] ?? [143, 107, 38];
        const sweep = (cat.amount / stackTotal) * Math.PI * 2;
        const steps = Math.max(3, Math.ceil((sweep / (Math.PI * 2)) * 28));
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        for (let k = 0; k < steps; k++) {
          const a0 = startAngle + (sweep * k) / steps;
          const a1 = startAngle + (sweep * (k + 1)) / steps;
          doc.triangle(
            dCx,
            dCy,
            dCx + Math.cos(a0) * outerR,
            dCy + Math.sin(a0) * outerR,
            dCx + Math.cos(a1) * outerR,
            dCy + Math.sin(a1) * outerR,
            "F"
          );
        }
        startAngle += sweep;

        const legendY = chartTopY + 46 + idx * 19;
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.circle(rightX + 104, legendY - 2.5, 3.2, "F");
        doc.setFontSize(7.8);
        doc.setTextColor(28, 26, 21);
        doc.text(`${cat.category.slice(0, 14)} (${cat.share}%)`, rightX + 112, legendY);
      });

      // Punch solid center circle matching background panel
      doc.setFillColor(251, 248, 241);
      doc.circle(dCx, dCy, innerR, "F");
      doc.setFontSize(6.5);
      doc.setTextColor(120, 112, 98);
      doc.text("TOTAL", dCx, dCy - 2, { align: "center" });
      doc.setFontSize(7.2);
      doc.setTextColor(28, 26, 21);
      doc.text(formatPdfMoney(stackTotal, report.currency, { compact: true }), dCx, dCy + 7, { align: "center" });
    } else {
      doc.setFontSize(8);
      doc.setTextColor(120, 112, 98);
      doc.text("No category expenses recorded in selected range.", rightX, chartTopY + 46);
    }

    afterChartY = chartTopY + chartBoxH;
  }

  // Category Breakdown Table
  if (report.categories.length > 0) {
    autoTable(doc, {
      startY: afterChartY + 14,
      head: [["Category", `Amount (${report.currency})`, "Share"]],
      body: report.categories.map((c) => [
        c.category,
        formatPdfMoney(c.amount, report.currency),
        `${c.sharePct}%`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [143, 107, 38], textColor: [255, 254, 250] },
    });
  }

  const afterCatY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterChartY + 20;

  // Transactions Table
  autoTable(doc, {
    startY: afterCatY + 18,
    head: [["Date", "Type", "Category", "Description", `Amount (${report.currency})`]],
    body:
      report.transactions.length > 0
        ? report.transactions.slice(0, 250).map((tx) => [
            tx.date,
            tx.type,
            tx.category,
            tx.description || "—",
            formatPdfMoney(tx.amount, report.currency),
          ])
        : [["—", "—", "—", "No transactions match the selected filters.", "—"]],
    styles: { fontSize: 8, cellPadding: 4.5 },
    headStyles: { fillColor: [30, 26, 19], textColor: [255, 254, 250] },
    showHead: "everyPage",
  });

  // Footer with page numbers on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(120, 112, 98);
    doc.text(
      `EasyAssets · Every asset. Every decision. One intelligent platform.   Page ${i} of ${pageCount}`,
      40,
      pageH - 22
    );
  }

  const out = doc.output("arraybuffer");
  return new Uint8Array(out);
}
