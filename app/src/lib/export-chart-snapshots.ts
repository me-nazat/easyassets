import { formatChartCurrencyTick, prepareCategoryDonutSeries } from "@/lib/chart-format";
import { CHART_SERIES_VARS, hashCategorySlot, readCssToken } from "@/lib/design-tokens";
import { deriveBudgetWaterfallData } from "@/lib/diagram-data";
import type { BuiltReportPayload } from "@/services/reports.service";

/**
 * Renders a 2x high-DPI (1600x720) composite PNG snapshot of the upgraded report charts
 * (Budget Deduction Waterfall / Cash Flow Bridge + Top-5 & Other Category Allocation Donut)
 * onto an explicit solid opaque background for lossless PDF & Excel embedding.
 */
export function renderReportCharts2xPng(
  report: BuiltReportPayload,
  options: { dark?: boolean } = {}
): string | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isDark = options.dark ?? false;
  const bgSolid = isDark ? "#0E0C09" : "#FBF8F1";
  const cardBg = isDark ? "#16130E" : "#FFFEFA";
  const borderCol = isDark ? "rgba(232, 211, 160, 0.16)" : "rgba(120, 95, 40, 0.16)";
  const gridCol = isDark ? "rgba(232, 211, 160, 0.10)" : "rgba(120, 95, 40, 0.10)";
  const ink = isDark ? "#F3EEE2" : "#1C1A15";
  const inkSec = isDark ? "#D8D0C0" : "#454036";
  const inkMuted = isDark ? "#A39A88" : "#6B6457";
  const primary = isDark ? "#D9B56A" : "#7A5A18";
  const emerald = isDark ? "#8FC7AB" : "#2E6B4F";
  const rose = isDark ? "#E0A18C" : "#8A4B2A";
  const palette = CHART_SERIES_VARS.map((v) => readCssToken(v.slice(4, -1)) || primary);

  // Solid opaque background fill (never transparent)
  ctx.fillStyle = bgSolid;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header metadata ribbon
  ctx.fillStyle = ink;
  ctx.font = '700 28px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText("EasyAssets Visual Summary", 48, 52);
  ctx.fillStyle = inkMuted;
  ctx.font = '500 18px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    `${report.topic.toUpperCase()}  ·  ${report.startDate} to ${report.endDate}  ·  in ${report.currency}`,
    48,
    82
  );

  // Left card: Budget Deduction Waterfall / Cash Flow Bridge
  const leftX = 48;
  const cardY = 108;
  const cardW = 736;
  const cardH = 564;
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(leftX, cardY, cardW, cardH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '700 22px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    report.budgets.length > 0 ? "Cash-Flow & Budget Waterfall" : "Cash Flow Snapshot",
    leftX + 28,
    cardY + 42
  );
  ctx.fillStyle = inkMuted;
  ctx.font = '500 15px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText(`Income deductions stepping down to net balance (${report.currency})`, leftX + 28, cardY + 68);

  const wf =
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

  const steps =
    wf && !wf.isEmpty && wf.steps.length >= 2
      ? wf.steps.slice(0, 7)
      : [
          {
            id: "inc",
            label: "Income",
            delta: report.kpis.totalIncome,
            baselineStart: 0,
            baselineEnd: report.kpis.totalIncome,
            kind: "income" as const,
          },
          {
            id: "exp",
            label: "Expenses",
            delta: -report.kpis.totalExpense,
            baselineStart: report.kpis.totalIncome,
            baselineEnd: report.kpis.totalIncome - report.kpis.totalExpense,
            kind: "expense" as const,
          },
          {
            id: "net",
            label: "Net",
            delta: report.kpis.netCashFlow,
            baselineStart: 0,
            baselineEnd: report.kpis.netCashFlow,
            kind: "net" as const,
          },
        ];

  const wfValues = steps.flatMap((s) => [0, s.baselineStart, s.baselineEnd]);
  const minVal = Math.min(0, ...wfValues);
  const maxVal = Math.max(100, ...wfValues);
  const span = Math.max(1, maxVal - minVal);
  const plotL = leftX + 42;
  const plotR = leftX + cardW - 32;
  const plotTop = cardY + 122;
  const plotBot = cardY + cardH - 76;
  const plotH = plotBot - plotTop;
  const mapY = (v: number) => plotBot - ((v - minVal) / span) * plotH;

  // <=4 horizontal hairlines
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 3; i++) {
    const val = minVal + (span * i) / 3;
    const y = mapY(val);
    ctx.strokeStyle = Math.abs(val) < 1 ? borderCol : gridCol;
    ctx.beginPath();
    ctx.moveTo(plotL, y);
    ctx.lineTo(plotR, y);
    ctx.stroke();
  }

  const bandW = (plotR - plotL) / Math.max(1, steps.length);
  const barW = Math.min(68, bandW * 0.56);
  steps.forEach((step, idx) => {
    const cx = plotL + idx * bandW + bandW / 2;
    const x = cx - barW / 2;
    const yTop = Math.min(mapY(step.baselineStart), mapY(step.baselineEnd));
    const yBot = Math.max(mapY(step.baselineStart), mapY(step.baselineEnd));
    const h = Math.max(8, yBot - yTop);

    const col =
      step.kind === "income"
        ? primary
        : step.kind === "net"
          ? emerald
          : step.kind === "overspent"
            ? rose
            : palette[hashCategorySlot(step.label)] || primary;

    if (idx + 1 < steps.length) {
      const nextCx = plotL + (idx + 1) * bandW + bandW / 2;
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + barW, mapY(step.baselineEnd));
      ctx.lineTo(nextCx - barW / 2, mapY(step.baselineEnd));
      ctx.stroke();
    }

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(x, yTop, barW, h, 8);
    ctx.fill();

    ctx.fillStyle = inkSec;
    ctx.textAlign = "center";
    ctx.font = '600 15px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      formatChartCurrencyTick(step.delta, report.currency, { fixedDecimals: 1 }),
      cx,
      Math.max(cardY + 104, yTop - 10)
    );

    ctx.fillStyle = inkMuted;
    ctx.font = '600 15px "Geist", "Noto Sans Bengali", sans-serif';
    const shortLbl = step.label.length > 9 ? `${step.label.slice(0, 8)}…` : step.label;
    ctx.fillText(shortLbl, cx, plotBot + 32);
  });
  ctx.textAlign = "left";

  // Right card: Category Allocation Donut (Top-5 + Other parity)
  const rightX = leftX + cardW + 32;
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rightX, cardY, cardW, cardH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '700 22px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText("Category Allocation Donut", rightX + 28, cardY + 42);
  ctx.fillStyle = inkMuted;
  ctx.font = '500 15px "Geist", "Noto Sans Bengali", sans-serif';
  ctx.fillText(`Top 5 categories + Other (${report.currency})`, rightX + 28, cardY + 68);

  const slices = prepareCategoryDonutSeries(
    report.categories.map((c) => ({ category: c.category, amount: c.amount, share: c.sharePct })),
    5
  );
  const totalSliceAmt = slices.reduce((s, item) => s + item.amount, 0);

  if (slices.length > 0 && totalSliceAmt > 0) {
    const cx = rightX + 195;
    const cy = cardY + 318;
    const radius = 128;
    let angle = -Math.PI / 2;

    slices.forEach((s, idx) => {
      const color = s.category === "Other" ? inkMuted : palette[hashCategorySlot(s.category)] || primary;
      const sweep = (s.amount / totalSliceAmt) * Math.PI * 2;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 44;
      ctx.arc(cx, cy, radius, angle, angle + Math.max(0.04, sweep - 0.025));
      ctx.stroke();
      angle += sweep;

      // Synced right-column legend chip
      const rowY = cardY + 178 + idx * 58;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(rightX + 372, rowY - 14, 18, 18, 5);
      ctx.fill();

      ctx.fillStyle = ink;
      ctx.font = '600 18px "Geist", "Noto Sans Bengali", sans-serif';
      const catText = s.category.length > 15 ? `${s.category.slice(0, 14)}…` : s.category;
      ctx.fillText(catText, rightX + 402, rowY);

      ctx.fillStyle = inkMuted;
      ctx.font = '600 16px "Geist", "Noto Sans Bengali", sans-serif';
      ctx.fillText(
        `${formatChartCurrencyTick(s.amount, report.currency, { fixedDecimals: 1 })} · ${s.share}%`,
        rightX + 402,
        rowY + 22
      );
    });

    // Donut center readout
    ctx.textAlign = "center";
    ctx.fillStyle = inkMuted;
    ctx.font = '600 14px "Geist", sans-serif';
    ctx.fillText("TOTAL", cx, cy - 10);
    ctx.fillStyle = ink;
    ctx.font = '700 24px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText(formatChartCurrencyTick(totalSliceAmt, report.currency, { fixedDecimals: 1 }), cx, cy + 20);
    ctx.textAlign = "left";
  } else {
    ctx.fillStyle = inkMuted;
    ctx.font = '500 18px "Geist", sans-serif';
    ctx.fillText("No category spending recorded in selected window.", rightX + 40, cardY + 280);
  }

  return canvas.toDataURL("image/png");
}
