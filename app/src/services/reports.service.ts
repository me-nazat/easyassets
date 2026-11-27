import type ExcelJS from "exceljs";
import { convertCurrencyAmount, formatCurrency } from "@/lib/currency";
import { getMonthBounds, toMonthKey } from "@/lib/dateUtils";
import { assignCategoryColorSlots, CHART_SERIES_PRINT_RGB } from "@/lib/design-tokens";
import { getUsdExchangeRates } from "@/lib/rates";
import { listBudgetsForUser } from "@/repositories/planning.repo";
import { listTransactionsForUser } from "@/repositories/transactions.repo";

export type ReportTopic = "summary" | "budget" | "expenses" | "income";

export interface ReportFilterOptions {
  topic?: ReportTopic;
  startDate?: string;
  endDate?: string;
  categories?: string[];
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

  // Branded Header Banner
  doc.setFillColor(10, 14, 27);
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setFillColor(19, 109, 236);
  doc.roundedRect(40, 22, 34, 34, 6, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text("EA", 47, 44);
  doc.setFontSize(18);
  doc.text("EasyAssets Financial Report", 86, 39);
  doc.setFontSize(9.5);
  doc.setTextColor(180, 195, 220);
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
    headStyles: { fillColor: [19, 109, 236] },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;

  // Print-ready solid-background vector chart panel (2x high-DPI vector scale for crisp PDF print)
  const chartTopY = afterSummaryY + 14;
  const chartBoxW = pageWidth - 80;
  const chartBoxH = 128;

  // Solid light surface background card for print legibility
  doc.setFillColor(246, 248, 251);
  doc.setDrawColor(216, 224, 236);
  doc.setLineWidth(0.75);
  doc.roundedRect(40, chartTopY, chartBoxW, chartBoxH, 8, 8, "FD");

  // Left sub-panel: Cash Flow Bar Visual
  doc.setFontSize(9.5);
  doc.setTextColor(11, 18, 33);
  doc.text("Cash Flow Snapshot", 54, chartTopY + 18);

  const flowMax = Math.max(1, report.kpis.totalIncome, report.kpis.totalExpense, Math.abs(report.kpis.netCashFlow));
  const barAreaW = (chartBoxW / 2) - 96;
  const flowBars: Array<{ label: string; value: number; rgb: readonly [number, number, number] }> = [
    { label: "Income", value: report.kpis.totalIncome, rgb: [16, 185, 129] },
    { label: "Expense", value: report.kpis.totalExpense, rgb: [255, 42, 95] },
    {
      label: "Net",
      value: Math.abs(report.kpis.netCashFlow),
      rgb: report.kpis.netCashFlow >= 0 ? [19, 109, 236] : [255, 42, 95],
    },
  ];
  flowBars.forEach((b, idx) => {
    const rowY = chartTopY + 34 + idx * 28;
    doc.setFontSize(8);
    doc.setTextColor(86, 98, 117);
    doc.text(b.label, 54, rowY + 9);

    doc.setFillColor(232, 238, 246);
    doc.roundedRect(102, rowY, barAreaW, 12, 3, 3, "F");

    const w = Math.max(2, (b.value / flowMax) * barAreaW);
    doc.setFillColor(b.rgb[0], b.rgb[1], b.rgb[2]);
    doc.roundedRect(102, rowY, w, 12, 3, 3, "F");

    doc.setTextColor(11, 18, 33);
    doc.text(formatPdfMoney(b.value, report.currency, { compact: true }), 108 + barAreaW, rowY + 9);
  });

  // Right sub-panel: Category Allocation Stacked Distribution Bar + Top 4 Swatches
  const rightX = 40 + chartBoxW / 2 + 12;
  doc.setFontSize(9.5);
  doc.setTextColor(11, 18, 33);
  doc.text("Category Allocation", rightX, chartTopY + 18);

  const topCats = report.categories.slice(0, 5);
  const catSlots = assignCategoryColorSlots(topCats.map((c) => c.category));
  const stackW = chartBoxW / 2 - 28;
  if (topCats.length > 0) {
    const stackTotal = Math.max(1, topCats.reduce((s, c) => s + c.amount, 0));
    let segX = rightX;
    topCats.forEach((cat, idx) => {
      const slot = catSlots.get(cat.category) ?? idx % CHART_SERIES_PRINT_RGB.length;
      const rgb = CHART_SERIES_PRINT_RGB[slot] ?? [19, 109, 236];
      const segW = Math.max(3, (cat.amount / stackTotal) * stackW);
      doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      doc.rect(segX, chartTopY + 30, segW, 11, "F");
      segX += segW;

      if (idx < 4) {
        const legendY = chartTopY + 56 + idx * 16;
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.circle(rightX + 4, legendY - 2.5, 3.2, "F");
        doc.setFontSize(8);
        doc.setTextColor(11, 18, 33);
        doc.text(`${cat.category.slice(0, 16)} (${cat.sharePct}%)`, rightX + 12, legendY);
      }
    });
  } else {
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.text("No category expenses recorded in selected range.", rightX, chartTopY + 46);
  }

  const afterChartY = chartTopY + chartBoxH;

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
      headStyles: { fillColor: [16, 185, 129] },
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
    headStyles: { fillColor: [18, 24, 43] },
    showHead: "everyPage",
  });

  // Footer with page numbers on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(
      `EasyAssets · Every asset. Every decision. One intelligent platform.   Page ${i} of ${pageCount}`,
      40,
      pageH - 22
    );
  }

  const out = doc.output("arraybuffer");
  return new Uint8Array(out);
}
