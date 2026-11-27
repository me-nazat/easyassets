"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { addDaysIso, toIsoDate } from "@/lib/dateUtils";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { BuiltReportPayload, ReportTopic } from "@/services/reports.service";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { useTactileProps } from "@/components/ui/motion-primitives";
import { MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { ChartCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";

const CategoryAllocationDonut = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CategoryAllocationDonut),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const SnapshotCardGenerator = dynamic(
  () => import("@/components/reports/SnapshotCardGenerator").then((m) => m.SnapshotCardGenerator),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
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
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip");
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
  const [morphingPreview, setMorphingPreview] = useState(false);
  const [liveReport, setLiveReport] = useState<BuiltReportPayload | null>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (!enabled) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMorphingPreview(true);
    const id = window.setTimeout(() => setMorphingPreview(false), 180);
    return () => window.clearTimeout(id);
  }, [outputFormat, topic, preset, selectedCategories, enabled]);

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

  const activeWindow = resolveDates();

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
                  icon: <AppIcon name="analytics" size={20} />,
                },
                {
                  id: "snapshot",
                  label: "Snapshot Card",
                  icon: <AppIcon name="photo_library" size={20} />,
                },
              ]}
            />
          }
        />
      </PageSection>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {loadingReport
          ? "Generating report..."
          : liveReport
          ? `Report ready with ${liveReport.kpis.transactionCount} matching entries.`
          : ""}
      </div>
      {!user ? (
        <GuestGuard actionLabel="Sign in to generate live reports, PDFs, and Excel workbooks">
          <></>
        </GuestGuard>
      ) : null}

      {studioTab === "snapshot" ? (
        <SnapshotCardGenerator />
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-6)] lg:grid-cols-12">
          <Card tier="sunken" className="lg:col-span-4 space-y-5 h-fit">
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
                    <motion.button
                      key={cat}
                      type="button"
                      {...chipMotion}
                      onClick={() => toggleCategory(cat)}
                      className={
                        active
                          ? "rounded-[var(--radius-pill)] bg-primary px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          : "rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/60 px-2.5 py-1 text-[11px] font-medium text-[var(--ea-ink-secondary)] cursor-pointer hover:text-[var(--ea-ink)]"
                      }
                    >
                      {cat}
                    </motion.button>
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
                    { id: "live", label: "Live View", icon: "monitoring" },
                    { id: "pdf", label: "PDF Export", icon: "summarize" },
                    { id: "xlsx", label: "Excel Export", icon: "bar_chart" },
                    { id: "both", label: "PDF & Excel", icon: "download" },
                  ] as const
                ).map((fmt) => {
                  const active = outputFormat === fmt.id;
                  return (
                    <motion.button
                      key={fmt.id}
                      type="button"
                      {...chipMotion}
                      onClick={() => setOutputFormat(fmt.id)}
                      className={
                        active
                          ? "relative flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2.5 text-xs font-semibold text-[var(--ea-primary-text)] cursor-pointer"
                          : "relative flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 px-3 py-2.5 text-xs font-medium text-[var(--ea-ink-secondary)] cursor-pointer hover:text-[var(--ea-ink)]"
                      }
                    >
                      {active ? (
                        <motion.span
                          layoutId={enabled ? "reports-format-pill" : undefined}
                          transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                          className="absolute inset-0 rounded-[var(--radius-control)] border border-primary bg-primary/12"
                        />
                      ) : null}
                      <AppIcon name={fmt.icon} size={20} className="relative z-10 !w-4 !h-4" />
                      <span className="relative z-10">{fmt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {validationError ? (
              <SurfaceErrorState
                title="Report Request Error"
                message={validationError}
                onRetry={() => void handleRunReport()}
                className="p-4 text-left"
              />
            ) : null}

            <Button
              className="w-full"
              sheen
              loading={loadingReport}
              onClick={() => void handleRunReport()}
              leftIcon={
                <AppIcon name={outputFormat === "live" ? "play_arrow" : "download"} size={20} />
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
            {loadingReport || morphingPreview ? (
              <div className="space-y-5">
                <ChartCardSkeleton />
                <TableSkeleton rows={5} />
              </div>
            ) : liveReport && outputFormat === "live" ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key="live-result"
                  initial={enabled ? { opacity: 0, y: 8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                  className="space-y-6"
                >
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
                  <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
                    <StatCard
                      tier="hero"
                      className="lg:col-span-6"
                      label="Net Cash Flow"
                      value={liveReport.kpis.netCashFlow}
                      currency={liveReport.currency}
                      delta={`${liveReport.kpis.savingsRate}% saved`}
                      deltaTone={liveReport.kpis.netCashFlow >= 0 ? "emerald" : "rose"}
                      iconTone="primary"
                      icon={<AppIcon name="savings" size={20} />}
                    />
                    <StatCard
                      className="lg:col-span-3"
                      label="Income"
                      value={liveReport.kpis.totalIncome}
                      currency={liveReport.currency}
                      deltaTone="emerald"
                      iconTone="emerald"
                      icon={<AppIcon name="trending_up" size={20} />}
                    />
                    <StatCard
                      className="lg:col-span-3"
                      label="Expenses"
                      value={liveReport.kpis.totalExpense}
                      currency={liveReport.currency}
                      deltaTone="rose"
                      iconTone="rose"
                      icon={<AppIcon name="credit_card" size={20} />}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-12">
                    <Card tier="standard" className="md:col-span-7">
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

                    <Card tier="sunken" className="md:col-span-5">
                      <CardHeader title="Category Summary" />
                      <div className="mt-3 divide-y divide-[var(--ea-divider)]">
                        {liveReport.categories.length === 0 ? (
                          <p className="py-6 text-xs text-[var(--ea-ink-muted)]">
                            No category activity in selected period.
                          </p>
                        ) : (
                          liveReport.categories.map((c, idx) => (
                            <MotionListItem key={c.category} index={idx} stagger={0.04}>
                              <div className="flex justify-between py-2.5 text-xs">
                                <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                                <span className="font-semibold tabular-nums text-[var(--ea-ink-secondary)]">
                                  <Money value={c.amount} currency={liveReport.currency} /> ({c.sharePct}%)
                                </span>
                              </div>
                            </MotionListItem>
                          ))
                        )}
                      </div>
                    </Card>
                  </div>

                  {liveReport.transactions.length === 0 ? (
                    <EmptyState
                      illustration="search"
                      title="No matching rows in report window"
                      description="Expand your date range or clear category filters to include more entries."
                    />
                  ) : (
                    <Table
                      rows={liveReport.transactions.slice(0, 50)}
                      getRowKey={(r, i) => `${r.date}-${i}`}
                      footer={
                        <span>
                          Showing {Math.min(50, liveReport.transactions.length)} of{" "}
                          {liveReport.transactions.length} matching entries
                        </span>
                      }
                      columns={[
                        {
                          key: "date",
                          header: "Date",
                          sortValue: (tx) => tx.date,
                          render: (tx) => <span className="text-xs tabular-nums">{tx.date}</span>,
                        },
                        {
                          key: "desc",
                          header: "Description",
                          render: (tx) => <span className="font-medium">{tx.description}</span>,
                        },
                        {
                          key: "cat",
                          header: "Category",
                          render: (tx) => <Badge tone="neutral">{tx.category}</Badge>,
                        },
                        {
                          key: "amt",
                          header: "Amount",
                          align: "right",
                          sortValue: (tx) => tx.amount,
                          render: (tx) => (
                            <span
                              className={
                                tx.type === "earning"
                                  ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums"
                                  : "font-semibold text-[var(--ea-rose-text)] tabular-nums"
                              }
                            >
                              {tx.type === "earning" ? "+" : "−"}
                              <Money value={tx.amount} currency={liveReport.currency} />
                            </span>
                          ),
                        },
                      ]}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            ) : (
              /* Live Format Blueprint Preview Morphing immediately on format/filter changes */
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${outputFormat}-${topic}-${preset}`}
                  initial={enabled ? { opacity: 0, y: 8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                >
                  <Card elevated className="p-6 sm:p-8 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ea-divider)] pb-4">
                      <div>
                        <Badge tone="primary">
                          {outputFormat === "pdf"
                            ? "Branded PDF Preview"
                            : outputFormat === "xlsx"
                            ? "Excel Workbook Preview"
                            : outputFormat === "both"
                            ? "Dual PDF + Excel Package"
                            : "Live Statement Blueprint"}
                        </Badge>
                        <h2 className="font-heading text-xl font-semibold text-[var(--ea-ink)] mt-2">
                          EasyAssets {topic.charAt(0).toUpperCase() + topic.slice(1)} Statement
                        </h2>
                        <p className="text-xs text-[var(--ea-ink-muted)] mt-1 tabular-nums">
                          Window: {activeWindow.startDate} → {activeWindow.endDate} · Base Currency: {currency} · Categories:{" "}
                          {selectedCategories.length ? selectedCategories.join(", ") : "All"}
                        </p>
                      </div>
                      <AppIcon
                        name={
                          outputFormat === "pdf"
                            ? "picture_as_pdf"
                            : outputFormat === "xlsx"
                            ? "table_view"
                            : "analytics"
                        }
                        size={24}
                        className="text-[var(--ea-primary-text)]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                          Included Sections
                        </span>
                        <p className="text-xs font-semibold text-[var(--ea-ink)] mt-1.5">
                          {outputFormat === "xlsx"
                            ? "3 Worksheets (Summary, Ledger, Categories)"
                            : outputFormat === "pdf"
                            ? "Cover KPIs + Vector Charts + Audit Table"
                            : outputFormat === "both"
                            ? "Full PDF + Multi-Sheet Excel Bundle"
                            : "Interactive KPIs + Donut + Ledger Table"}
                        </p>
                      </div>
                      <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                          FX Fidelity
                        </span>
                        <p className="text-xs font-semibold text-[var(--ea-ink)] mt-1.5">
                          Normalized to {currency} with original currency preserved
                        </p>
                      </div>
                      <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                          Audit Trail
                        </span>
                        <p className="text-xs font-semibold text-[var(--ea-ink)] mt-1.5">
                          Timestamped &amp; logged to Activity History
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      Click <strong>{outputFormat === "live" ? "View Live Report" : "Download"}</strong> on the left to compile and render live vault records for this exact configuration.
                    </p>
                  </Card>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      )}
    </PageIntro>
  );
}
