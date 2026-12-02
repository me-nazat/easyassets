"use client";

import { toast } from "@/components/ui/Toast";

export type ExportFormat = "csv" | "xlsx" | "pdf";

export interface DownloadExportOptions {
  format: ExportFormat;
  topic?: string;
  currency?: string;
  startDate?: string;
  endDate?: string;
  categories?: ReadonlyArray<string>;
  chartSnapshotPng?: string;
  fallbackName?: string;
  successMessage?: string;
  onProgress?: (busy: boolean) => void;
}

/**
 * Unified same-origin export mechanism across `/transactions`, `/reports`, `/settings`, and `/tax-center`.
 * Sends session cookies via `credentials: "include"`, avoids document navigation, and reports status via Toast.
 */
export async function downloadExport({
  format,
  topic,
  currency,
  startDate,
  endDate,
  categories,
  chartSnapshotPng,
  fallbackName,
  successMessage,
  onProgress,
}: DownloadExportOptions): Promise<{ filename: string } | null> {
  onProgress?.(true);
  try {
    const isRichReportPost = Boolean(topic || chartSnapshotPng || (categories && categories.length > 0));
    const url = isRichReportPost
      ? "/api/export"
      : `/api/export?${new URLSearchParams({
          format,
          ...(currency ? { currency } : {}),
          ...(startDate ? { startDate } : {}),
          ...(endDate ? { endDate } : {}),
        }).toString()}`;

    const res = await fetch(
      url,
      isRichReportPost
        ? {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              format,
              topic,
              currency,
              startDate,
              endDate,
              categories,
              chartSnapshotPng,
            }),
          }
        : {
            method: "GET",
            credentials: "include",
          }
    );

    if (!res.ok) {
      let msg = `Export failed (${res.status})`;
      try {
        const json = (await res.json()) as { error?: string; message?: string };
        if (json.error || json.message) msg = json.error ?? json.message ?? msg;
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(msg);
    }

    const blob = await res.blob();
    const cd = res.headers.get("content-disposition") ?? "";
    const match = /filename="?([^";\n]+)"?/i.exec(cd);
    const filename = match?.[1] ?? fallbackName ?? `easyassets-summary-ledger.${format}`;

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);

    toast.success(successMessage ?? `Downloaded ${filename}`);
    return { filename };
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Could not export statement");
    return null;
  } finally {
    onProgress?.(false);
  }
}
