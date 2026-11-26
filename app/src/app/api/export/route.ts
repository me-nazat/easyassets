import { type NextRequest } from "next/server";
import { extractRequestMeta, requireAuth } from "@/lib/auth";
import { apiSuccess, handleRouteError } from "@/lib/api-errors";
import { insertAuditLog } from "@/repositories/audit.repo";
import {
  buildFilteredReportData,
  generateCsvExport,
  generateExcelReport,
  generatePdfReport,
  type ReportTopic,
} from "@/services/reports.service";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const params = new URL(req.url).searchParams;
    const format = (params.get("format") || "csv").toLowerCase();
    const currency = params.get("currency") || ctx.user.currency || "BDT";
    const topicParam = params.get("topic") as ReportTopic | null;
    const topic: ReportTopic =
      topicParam && ["summary", "budget", "expenses", "income"].includes(topicParam)
        ? topicParam
        : "summary";
    const startDate = params.get("startDate") || undefined;
    const endDate = params.get("endDate") || undefined;
    const categoriesRaw = params.get("categories") || "";
    const categories = categoriesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const options = { topic, startDate, endDate, categories };

    if (format === "json") {
      const data = await buildFilteredReportData(ctx.user.id, currency, options);
      return apiSuccess(data);
    }

    await insertAuditLog({
      userId: ctx.user.id,
      actor: ctx.user.email,
      action: "EXPORT_DATA",
      entityType: "report",
      entityId: `${format}:${topic}`,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    if (format === "pdf") {
      const pdfBytes = await generatePdfReport(ctx.user.id, currency, options);
      return new Response(Buffer.from(pdfBytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="easyassets-${topic}-report.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "xlsx" || format === "excel") {
      const xlsxBytes = await generateExcelReport(ctx.user.id, currency, options);
      return new Response(Buffer.from(xlsxBytes), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="easyassets-${topic}-report.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = await generateCsvExport(ctx.user.id, currency, options);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="easyassets-${topic}-ledger.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
