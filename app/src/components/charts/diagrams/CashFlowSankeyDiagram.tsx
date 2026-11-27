"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { deriveCashFlowSankeyData, type SankeyLink, type SankeyNode } from "@/lib/diagram-data";
import { INSTANT_TRANSITION, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";

interface PositionedNode extends SankeyNode {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface PositionedLink extends SankeyLink {
  path: string;
  strokeWidth: number;
  color: string;
  midX: number;
  midY: number;
}

export function CashFlowSankeyDiagram({
  summary,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  summary: DashboardSummary | null | undefined;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [activeId, setActiveId] = useState<string | null>(null);

  const flow = useMemo(() => deriveCashFlowSankeyData(summary), [summary]);

  const layout = useMemo(() => {
    if (flow.isEmpty) return { nodes: [] as PositionedNode[], links: [] as PositionedLink[] };

    const svgW = 760;
    const svgH = 310;
    const padY = 20;
    const usableH = svgH - padY * 2;
    const nodeW = 16;
    const colX: Record<0 | 1 | 2, number> = { 0: 148, 1: 372, 2: 596 };

    const resolveTone = (item: { tone: SankeyNode["tone"]; label: string; colorSlot?: number }) => {
      if (item.tone === "emerald") return theme.emerald;
      if (item.tone === "rose") return theme.rose;
      if (item.tone === "amber") return theme.amber;
      if (item.tone === "primary") return theme.primary;
      return theme.resolveCategoryColor(item.label, item.colorSlot);
    };

    const byCol: Record<0 | 1 | 2, SankeyNode[]> = { 0: [], 1: [], 2: [] };
    for (const n of flow.nodes) byCol[n.column].push(n);

    const posNodeMap = new Map<string, PositionedNode>();
    ([0, 1, 2] as const).forEach((col) => {
      const list = byCol[col];
      const gap = list.length > 1 ? 14 : 0;
      const totalGap = gap * Math.max(0, list.length - 1);
      const colSum = Math.max(1, list.reduce((s, n) => s + n.value, 0));
      const scaleH = Math.max(20, usableH - totalGap);

      // Compute proportional heights with a sensible minimum 14px bar height
      const rawHeights = list.map((n) => Math.max(14, (n.value / colSum) * scaleH));
      const rawSum = rawHeights.reduce((s, h) => s + h, 0);
      const normFactor = rawSum > scaleH ? scaleH / rawSum : 1;

      let cursorY = padY + (usableH - (rawSum * normFactor + totalGap)) / 2;
      list.forEach((n, idx) => {
        const h = rawHeights[idx] * normFactor;
        const placed: PositionedNode = {
          ...n,
          x: colX[col],
          y: cursorY,
          w: nodeW,
          h,
          color: resolveTone(n),
        };
        posNodeMap.set(n.id, placed);
        cursorY += h + gap;
      });
    });

    // Track per-node exit/entry offset accumulators so ribbons stack edge-to-edge neatly
    const srcUsed = new Map<string, number>();
    const dstUsed = new Map<string, number>();

    const links: PositionedLink[] = [];
    for (const l of flow.links) {
      const src = posNodeMap.get(l.source);
      const dst = posNodeMap.get(l.target);
      if (!src || !dst) continue;

      const srcOutFrac = l.value / Math.max(1, src.value);
      const dstInFrac = l.value / Math.max(1, dst.value);
      const ribbonH = Math.max(4, Math.min(src.h * srcOutFrac, dst.h * dstInFrac));

      const sOffset = srcUsed.get(src.id) ?? 0;
      const dOffset = dstUsed.get(dst.id) ?? 0;
      srcUsed.set(src.id, sOffset + src.h * srcOutFrac);
      dstUsed.set(dst.id, dOffset + dst.h * dstInFrac);

      const x0 = src.x + src.w;
      const y0 = src.y + Math.min(src.h - ribbonH / 2, sOffset + (src.h * srcOutFrac) / 2);
      const x1 = dst.x;
      const y1 = dst.y + Math.min(dst.h - ribbonH / 2, dOffset + (dst.h * dstInFrac) / 2);
      const cx = (x0 + x1) / 2;

      const color = resolveTone({
        tone: l.tone,
        label: dst.id === "hub:cashflow" ? src.label : dst.label,
        colorSlot: l.colorSlot,
      });

      links.push({
        ...l,
        path: `M ${x0} ${y0} C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`,
        strokeWidth: ribbonH,
        color,
        midX: cx,
        midY: (y0 + y1) / 2,
      });
    }

    return { nodes: [...posNodeMap.values()], links, svgW, svgH };
  }, [flow, theme]);

  // Highlight active node + all connected upstream/downstream paths (40% dim on unrelated paths)
  const highlightedIds = useMemo(() => {
    if (!activeId) return null;
    const set = new Set<string>([activeId]);
    const activeLink = layout.links.find((l) => l.id === activeId);
    if (activeLink) {
      set.add(activeLink.source);
      set.add(activeLink.target);
      return set;
    }
    for (const l of layout.links) {
      if (l.source === activeId || l.target === activeId) {
        set.add(l.id);
        set.add(l.source);
        set.add(l.target);
      }
    }
    return set;
  }, [activeId, layout.links]);

  const activeDetails = useMemo(() => {
    if (!activeId) return null;
    const node = layout.nodes.find((n) => n.id === activeId);
    if (node) {
      return {
        header: node.label,
        rows: [
          {
            key: node.id,
            label: node.column === 0 ? "Inflow stream" : node.column === 1 ? "Total clearing" : "Allocation",
            value: formatCurrency(node.value, currency),
            color: node.color,
          },
          {
            key: "share",
            label: "Share of pool",
            value: `${node.sharePct}%`,
            color: theme.primary,
          },
        ],
      };
    }
    const link = layout.links.find((l) => l.id === activeId);
    if (link) {
      const src = layout.nodes.find((n) => n.id === link.source);
      const dst = layout.nodes.find((n) => n.id === link.target);
      return {
        header: `${src?.label ?? ""} → ${dst?.label ?? ""}`,
        rows: [
          {
            key: link.id,
            label: "Flow volume",
            value: formatCurrency(link.value, currency),
            color: link.color,
          },
          {
            key: "share",
            label: "Pool ratio",
            value: `${link.sharePct}%`,
            color: theme.primary,
          },
        ],
      };
    }
    return null;
  }, [activeId, layout, currency, theme.primary]);

  const dataTable = useMemo(
    () => ({
      caption: `Period cash flow routing in ${currency}`,
      headers: ["Node", "Stage", "Amount", "Pool Share"],
      rows: flow.nodes.map((n) => [
        n.label,
        n.column === 0 ? "Source" : n.column === 1 ? "Pool" : "Destination",
        formatCurrency(n.value, currency),
        `${n.sharePct}%`,
      ]),
    }),
    [flow.nodes, currency]
  );

  return (
    <ChartFrame
      size="lg"
      height={320}
      loading={loading}
      error={error}
      isEmpty={flow.isEmpty}
      onRetry={onRetry}
      skeletonKind="sankey"
      emptyIllustration="transactions"
      emptyTitle="No cash flow routing data yet"
      emptyHint="Record earnings and categorized expenses to visualize how money flows into categories and savings."
      emptyActionLabel="Add a transaction"
      emptyActionHref="/transactions"
      ariaLabel={flow.summaryText}
      dataTable={dataTable}
    >
      <div className="relative min-w-0 max-w-full space-y-3 overflow-hidden">
        <div className="w-full max-w-full overflow-x-auto pb-1">
          <svg
            viewBox="0 0 760 310"
            className="h-[300px] w-full min-w-[620px]"
            role="img"
            aria-label={flow.summaryText}
          >
            {/* Column Headers */}
            <text x="148" y="12" textAnchor="end" fill={theme.inkMuted} fontSize="10" fontWeight="600">
              INCOME SOURCES
            </text>
            <text x="380" y="12" textAnchor="middle" fill={theme.inkMuted} fontSize="10" fontWeight="600">
              CLEARING POOL
            </text>
            <text x="612" y="12" textAnchor="start" fill={theme.inkMuted} fontSize="10" fontWeight="600">
              OUTFLOWS & RESERVE
            </text>

            {/* Cubic Sankey Ribbons */}
            {layout.links.map((link, idx) => {
              const isHighlighted = !highlightedIds || highlightedIds.has(link.id);
              const baseOpacity = isHighlighted ? (highlightedIds ? 0.65 : 0.34) : 0.14;
              return (
                <motion.path
                  key={link.id}
                  d={link.path}
                  fill="none"
                  stroke={link.color}
                  strokeWidth={link.strokeWidth}
                  strokeOpacity={baseOpacity}
                  initial={enabled ? { pathLength: 0 } : false}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={
                    enabled
                      ? {
                          duration: CHART_DURATIONS.areaDrawSec,
                          delay: idx * 0.032,
                          ease: CHART_EASE,
                        }
                      : INSTANT_TRANSITION
                  }
                  tabIndex={0}
                  role="button"
                  aria-label={`Flow ${link.sharePct}%: ${formatCurrency(link.value, currency)}`}
                  onMouseEnter={() => setActiveId(link.id)}
                  onFocus={() => setActiveId(link.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onBlur={() => setActiveId(null)}
                  className={cn(
                    "cursor-pointer outline-none transition-opacity duration-200 focus-visible:stroke-opacity-80"
                  )}
                />
              );
            })}

            {/* Nodes & Direct Amount Labels */}
            {layout.nodes.map((node) => {
              const isHighlighted = !highlightedIds || highlightedIds.has(node.id);
              return (
                <g
                  key={node.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${node.label}: ${formatCurrency(node.value, currency)} (${node.sharePct}%)`}
                  onMouseEnter={() => setActiveId(node.id)}
                  onFocus={() => setActiveId(node.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onBlur={() => setActiveId(null)}
                  style={{ opacity: isHighlighted ? 1 : 0.4 }}
                  className="cursor-pointer outline-none transition-opacity duration-200"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={4}
                    fill={node.color}
                  />
                  {node.column === 0 ? (
                    <g textAnchor="end">
                      <text
                        x={node.x - 10}
                        y={node.y + node.h / 2 - 3}
                        fill={theme.ink}
                        fontSize="11.5"
                        fontWeight="600"
                      >
                        {node.label}
                      </text>
                      <text
                        x={node.x - 10}
                        y={node.y + node.h / 2 + 10}
                        fill={theme.inkMuted}
                        fontSize="10.5"
                      >
                        {formatCurrency(node.value, currency, { compact: true })} ({node.sharePct}%)
                      </text>
                    </g>
                  ) : node.column === 1 ? (
                    <g textAnchor="middle">
                      <text
                        x={node.x + node.w / 2}
                        y={node.y + node.h + 15}
                        fill={theme.inkSecondary}
                        fontSize="11"
                        fontWeight="600"
                      >
                        {formatCurrency(node.value, currency, { compact: true })}
                      </text>
                    </g>
                  ) : (
                    <g textAnchor="start">
                      <text
                        x={node.x + node.w + 10}
                        y={node.y + node.h / 2 - 3}
                        fill={theme.ink}
                        fontSize="11.5"
                        fontWeight="600"
                      >
                        {node.label}
                      </text>
                      <text
                        x={node.x + node.w + 10}
                        y={node.y + node.h / 2 + 10}
                        fill={theme.inkMuted}
                        fontSize="10.5"
                      >
                        {formatCurrency(node.value, currency, { compact: true })} ({node.sharePct}%)
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Fixed-height inspection bar using unified ChartTooltipCard aesthetics (zero CLS) */}
        <div className="min-h-[38px] flex items-center justify-between gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 px-3 py-1.5 text-xs">
          {activeDetails ? (
            <div className="flex flex-wrap items-center justify-between w-full gap-2">
              <span className="font-semibold text-[var(--ea-ink)]">{activeDetails.header}</span>
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                {activeDetails.rows.map((r) => (
                  <span key={r.key} className="inline-flex items-center gap-1.5 font-semibold text-[var(--ea-ink-secondary)]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
                    {r.value}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <span className="text-[var(--ea-ink-muted)]">
              Hover or focus any income source, ribbon, or category node to trace connected cash flows.
            </span>
          )}
        </div>
        {activeDetails ? (
          <div className="pointer-events-none hidden sm:block absolute top-2 right-2 z-20">
            <ChartTooltipCard header={activeDetails.header} rows={activeDetails.rows} />
          </div>
        ) : null}
      </div>
    </ChartFrame>
  );
}
