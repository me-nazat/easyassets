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
  return handleExport(req, "GET");
}

export async function POST(req: NextRequest) {
  return handleExport(req, "POST");
}

async function handleExport(req: NextRequest, method: "GET" | "POST") {
  try {
    const ctx = await requireAuth(req);
    const meta = extractRequestMeta(req);
    const params = new URL(req.url).searchParams;

    let body: {
      format?: string;
      topic?: string;
      currency?: string;
      startDate?: string;
      endDate?: string;
      categories?: string[];
      chartSnapshotPng?: string;
    } = {};
    if (method === "POST") {
      try {
        body = (await req.json()) as typeof body;
      } catch {
        body = {};
      }
    }

    const format = (body.format || params.get("format") || "csv").toLowerCase();
    const currency = body.currency || params.get("currency") || ctx.user.currency || "BDT";
    const topicParam = (body.topic || params.get("topic")) as ReportTopic | null;
    const topic: ReportTopic =
      topicParam && ["summary", "budget", "expenses", "income"].includes(topicParam)
        ? topicParam
        : "summary";
    const startDate = body.startDate || params.get("startDate") || undefined;
    const endDate = body.endDate || params.get("endDate") || undefined;
    const categories = Array.isArray(body.categories)
      ? body.categories.map((s) => String(s).trim()).filter(Boolean)
      : (params.get("categories") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const chartSnapshotPng =
      typeof body.chartSnapshotPng === "string" &&
      body.chartSnapshotPng.startsWith("data:image/png;base64,") &&
      body.chartSnapshotPng.length <= 4 * 1024 * 1024
        ? body.chartSnapshotPng
        : undefined;

    const options = { topic, startDate, endDate, categories, chartSnapshotPng };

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
