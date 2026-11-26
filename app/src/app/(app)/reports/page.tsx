"use client";

import { useState } from "react";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { addDaysIso, toIsoDate } from "@/lib/dateUtils";
import type { BuiltReportPayload, ReportTopic } from "@/services/reports.service";
import { CategoryAllocationDonut } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { SnapshotCardGenerator } from "@/components/reports/SnapshotCardGenerator";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";

type DatePreset = "7d" | "30d" | "90d" | "year" | "custom";
type OutputFormat = "live" | "pdf" | "xlsx" | "both";

const REPORT_CATEGORIES = [
  "Food",
  "Housing",
  "Transport",
  "Utilities",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Travel",
  "Salary",
  "Freelance",
  "Dividends",
];

async function fetchAndDownloadReport(url: string, fallbackName: string) {
  const resp = await fetch(url, { credentials: "include" });
  if (!resp.ok) {
    throw new Error(`Export failed (${resp.status})`);
  }
  const blob = await resp.blob();
  const objUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objUrl;
  const cd = resp.headers.get("content-disposition") || "";
  const match = cd.match(/filename="([^"]+)"/);
  link.download = match?.[1] ?? fallbackName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objUrl);
}

export default function ReportsPage() {
  const { user, currency } = useApp();
  const todayIso = toIsoDate();

  const [studioTab, setStudioTab] = useState<"reports" | "snapshot">("reports");
  const [topic, setTopic] = useState<ReportTopic>("summary");
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [customRange, setCustomRange] = useState({
    start: addDaysIso(todayIso, -29),
    end: todayIso,
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("live");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [liveReport, setLiveReport] = useState<BuiltReportPayload | null>(null);

  function resolveDates(): { startDate: string; endDate: string } {
    if (preset === "7d") return { startDate: addDaysIso(todayIso, -6), endDate: todayIso };
    if (preset === "30d") return { startDate: addDaysIso(todayIso, -29), endDate: todayIso };
    if (preset === "90d") return { startDate: addDaysIso(todayIso, -89), endDate: todayIso };
    if (preset === "year") return { startDate: `${todayIso.slice(0, 4)}-01-01`, endDate: todayIso };
    return { startDate: customRange.start, endDate: customRange.end };
  }

  function buildExportQuery(fmt: "json" | "pdf" | "xlsx") {
    const { startDate, endDate } = resolveDates();
    const params = new URLSearchParams({
      format: fmt,
      topic,
      currency,
      startDate,
      endDate,
    });
    if (selectedCategories.length > 0) {
      params.set("categories", selectedCategories.join(","));
    }
    return `/api/export?${params.toString()}`;
  }

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  async function handleRunReport() {
    setValidationError(null);
    if (!user) {
      toast.error("Sign in to generate live reports and PDF/Excel exports");
      return;
    }
    const { startDate, endDate } = resolveDates();
    if (!startDate || !endDate || startDate > endDate) {
      setValidationError("Start date must be on or before the end date.");
      return;
    }

    if (outputFormat === "pdf") {
      setLoadingReport(true);
      try {
        await fetchAndDownloadReport(buildExportQuery("pdf"), `easyassets-${topic}-report.pdf`);
        toast.success("Downloaded branded PDF report");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "PDF export failed");
      } finally {
        setLoadingReport(false);
      }
      return;
    }
    if (outputFormat === "xlsx") {
      setLoadingReport(true);
      try {
        await fetchAndDownloadReport(buildExportQuery("xlsx"), `easyassets-${topic}-report.xlsx`);
        toast.success("Downloaded styled 3-sheet Excel workbook");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Excel export failed");
      } finally {
        setLoadingReport(false);
      }
      return;
    }
    if (outputFormat === "both") {
      setLoadingReport(true);
      try {
        await fetchAndDownloadReport(buildExportQuery("pdf"), `easyassets-${topic}-report.pdf`);
        await fetchAndDownloadReport(buildExportQuery("xlsx"), `easyassets-${topic}-report.xlsx`);
        toast.success("Generated & downloaded both PDF and Excel exports");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Export failed");
      } finally {
        setLoadingReport(false);
      }
      return;
    }

    setLoadingReport(true);
    try {
      const data = await apiFetch<BuiltReportPayload>(buildExportQuery("json"));
      setLiveReport(data);
      toast.success("Live report generated");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not generate report";
      setValidationError(msg);
      toast.error(msg);
    } finally {
      setLoadingReport(false);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
        eyebrow="Intelligence"
        title="Reports & Exports Studio"
        subtitle="Configure Live Reports, branded PDFs, multi-sheet Excel workbooks, or 2x Snapshot cards."
        actions={
          <Tabs
            layoutId="reports-studio-tab"
            value={studioTab}
            onChange={setStudioTab}
            items={[
              {
                id: "reports",
                label: "Statement Builder",
                icon: <MaterialIcon name="analytics" size={20} className="!text-[16px] !w-4 !h-4" />,
              },
              {
                id: "snapshot",
                label: "Snapshot Card",
                icon: <MaterialIcon name="photo_library" size={20} className="!text-[16px] !w-4 !h-4" />,
              },
            ]}
          />
        }
      />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to generate live reports, PDFs, and Excel workbooks">
          <></>
        </GuestGuard>
      ) : null}

      {studioTab === "snapshot" ? (
        <SnapshotCardGenerator />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-5 h-fit">
            <CardHeader
              title="Configure View"
              subtitle="Customize scope, categories, and output"
            />

            <Select
              label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value as ReportTopic)}
              options={[
                { value: "summary", label: "Full Summary" },
                { value: "budget", label: "Budget Breakdown" },
                { value: "expenses", label: "Detailed Expense Log" },
                { value: "income", label: "Income Streams" },
              ]}
            />

            <Select
              label="Date Range"
              value={preset}
              onChange={(e) => setPreset(e.target.value as DatePreset)}
              options={[
                { value: "7d", label: "Last 7 Days" },
                { value: "30d", label: "Last 30 Days" },
                { value: "90d", label: "Last 90 Days" },
                { value: "year", label: "This Year" },
                { value: "custom", label: "Custom Range" },
              ]}
            />

            {preset === "custom" ? (
              <DateRangePicker value={customRange} onChange={setCustomRange} />
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ea-ink-secondary)]">
                  Categories ({selectedCategories.length === 0 ? "All" : selectedCategories.length})
                </span>
                {selectedCategories.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCategories([])}
                    className="text-[var(--ea-primary-text)] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REPORT_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={
                        active
                          ? "rounded-[var(--radius-pill)] bg-primary px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          : "rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-2.5 py-1 text-[11px] font-medium text-[var(--ea-ink-secondary)] cursor-pointer hover:text-[var(--ea-ink)]"
                      }
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--ea-ink-secondary)]">
                Output Format
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "live", label: "Live View" },
                    { id: "pdf", label: "PDF Export" },
                    { id: "xlsx", label: "Excel Export" },
                    { id: "both", label: "PDF & Excel" },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setOutputFormat(fmt.id)}
                    className={
                      outputFormat === fmt.id
                        ? "rounded-[var(--radius-control)] border border-primary bg-primary/12 px-3 py-2.5 text-xs font-semibold text-[var(--ea-primary-text)] cursor-pointer"
                        : "rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 px-3 py-2.5 text-xs font-medium text-[var(--ea-ink-secondary)] cursor-pointer hover:text-[var(--ea-ink)]"
                    }
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {validationError ? (
              <p role="alert" className="rounded-[var(--radius-control)] bg-accent-rose/10 px-3 py-2 text-xs text-[var(--ea-rose-text)]">
                {validationError}
              </p>
            ) : null}

            <Button
              className="w-full"
              sheen
              loading={loadingReport}
              onClick={() => void handleRunReport()}
              leftIcon={
                <MaterialIcon name={outputFormat === "live" ? "play_arrow" : "download"} size={20} />
              }
            >
              {outputFormat === "live"
                ? "View Live Report"
                : outputFormat === "pdf"
                ? "Download PDF Export"
                : outputFormat === "xlsx"
                ? "Download Excel Export"
                : "Export PDF & Excel"}
            </Button>
          </Card>

          <div className="lg:col-span-8 space-y-6">
            {loadingReport ? (
              <TableSkeleton rows={6} />
            ) : !liveReport ? (
              <Card className="p-10 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] border border-primary/20 bg-primary/10 text-[var(--ea-primary-text)]">
                  <MaterialIcon name="analytics" size={24} />
                </div>
                <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                  Ready to render your report
                </h2>
                <p className="text-xs text-[var(--ea-ink-muted)] max-w-md mx-auto">
                  Select a topic, period, and categories on the left, then click{" "}
                  <strong>View Live Report</strong> or download PDF / Excel.
                </p>
              </Card>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="primary">{liveReport.topic.toUpperCase()}</Badge>
                    <Badge tone="neutral">
                      {liveReport.startDate} → {liveReport.endDate}
                    </Badge>
                  </div>
                  <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                    {liveReport.kpis.transactionCount} entries · {liveReport.currency}
                  </span>
                </div>

                {/* Asymmetric 6 / 3 / 3 Report Summary */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <StatCard
                    featured
                    className="lg:col-span-6"
                    label="Net Cash Flow"
                    value={liveReport.kpis.netCashFlow}
                    currency={liveReport.currency}
                    delta={`${liveReport.kpis.savingsRate}% saved`}
                    deltaTone={liveReport.kpis.netCashFlow >= 0 ? "emerald" : "rose"}
                    icon={<MaterialIcon name="savings" size={20} />}
                  />
                  <StatCard
                    className="lg:col-span-3"
                    label="Income"
                    value={liveReport.kpis.totalIncome}
                    currency={liveReport.currency}
                    deltaTone="emerald"
                    icon={<MaterialIcon name="trending_up" size={20} />}
                  />
                  <StatCard
                    className="lg:col-span-3"
                    label="Expenses"
                    value={liveReport.kpis.totalExpense}
                    currency={liveReport.currency}
                    deltaTone="rose"
                    icon={<MaterialIcon name="credit_card" size={20} />}
                  />
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  <Card className="md:col-span-7">
                    <CardHeader title="Category Distribution" />
                    <div className="mt-3">
                      <CategoryAllocationDonut
                        data={liveReport.categories.map((c) => ({
                          category: c.category,
                          amount: c.amount,
                          share: c.sharePct,
                        }))}
                        currency={liveReport.currency}
                      />
                    </div>
                  </Card>

                  <Card className="md:col-span-5">
                    <CardHeader title="Category Summary" />
                    <div className="mt-3 divide-y divide-[var(--ea-divider)]">
                      {liveReport.categories.length === 0 ? (
                        <p className="py-6 text-xs text-[var(--ea-ink-muted)]">
                          No category activity in selected period.
                        </p>
                      ) : (
                        liveReport.categories.map((c) => (
                          <div key={c.category} className="flex justify-between py-2.5 text-xs">
                            <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                            <span className="font-semibold tabular-nums text-[var(--ea-ink-secondary)]">
                              {formatCurrency(c.amount, liveReport.currency)} ({c.sharePct}%)
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                </div>

                <Table
                  rows={liveReport.transactions.slice(0, 50)}
                  getRowKey={(r, i) => `${r.date}-${i}`}
                  footer={<span>Showing {Math.min(50, liveReport.transactions.length)} of {liveReport.transactions.length} matching entries</span>}
                  columns={[
                    {
                      key: "date",
                      header: "Date",
                      sortValue: (t) => t.date,
                      render: (t) => <span className="text-xs tabular-nums">{t.date}</span>,
                    },
                    {
                      key: "desc",
                      header: "Description",
                      render: (t) => <span className="font-medium">{t.description}</span>,
                    },
                    {
                      key: "cat",
                      header: "Category",
                      render: (t) => <Badge tone="neutral">{t.category}</Badge>,
                    },
                    {
                      key: "amt",
                      header: "Amount",
                      align: "right",
                      sortValue: (t) => t.amount,
                      render: (t) => (
                        <span
                          className={
                            t.type === "earning"
                              ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums"
                              : "font-semibold tabular-nums"
                          }
                        >
                          {t.type === "earning" ? "+" : "-"}
                          {formatCurrency(t.amount, liveReport.currency)}
                        </span>
                      ),
                    },
                  ]}
                />
              </>
            )}
          </div>
        </div>
      )}
    </PageIntro>
  );
}
