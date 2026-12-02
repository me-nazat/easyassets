"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { deriveCashFlowSankeyData, type SankeyLink, type SankeyNode } from "@/lib/diagram-data";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { CHART_FONT_FAMILY, ChartFrame, ChartSvgText, FloatingChartTooltip, useChartTheme } from "@/components/charts/kit";

interface PositionedNode extends SankeyNode {
  x: number;
  y: number;
  w: number;
  h: number;
  labelY: number;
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
  const { ref: visibilityRef, inView } = useInViewOnce({ rootMargin: "40px 0px" });
  const theme = useChartTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [cursorPt, setCursorPt] = useState({ x: 360, y: 40, w: 720, h: 300 });

  const flow = useMemo(() => deriveCashFlowSankeyData(summary), [summary]);

  const layout = useMemo(() => {
    if (flow.isEmpty) return { nodes: [] as PositionedNode[], links: [] as PositionedLink[] };

    const svgW = 760;
    const svgH = 310;
    const padY = 24;
    const usableH = svgH - padY * 2;
    const nodeW = 16;
    const colX: Record<0 | 1 | 2, number> = flow.collapsedSingleSource
      ? { 0: 156, 1: 584, 2: 584 }
      : { 0: 148, 1: 372, 2: 596 };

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
      if (list.length === 0) return;
      const gap = list.length > 1 ? 14 : 0;
      const totalGap = gap * Math.max(0, list.length - 1);
      const colSum = Math.max(1, list.reduce((s, n) => s + n.value, 0));
      const scaleH = Math.max(20, usableH - totalGap);

      // Compute proportional heights with a sensible minimum 14px bar height
      const rawHeights = list.map((n) => Math.max(14, (n.value / colSum) * scaleH));
      const rawSum = rawHeights.reduce((s, h) => s + h, 0);
      const normFactor = rawSum > scaleH ? scaleH / rawSum : 1;

      let cursorY = padY + (usableH - (rawSum * normFactor + totalGap)) / 2;
      const colNodes: PositionedNode[] = [];
      list.forEach((n, idx) => {
        const h = rawHeights[idx] * normFactor;
        colNodes.push({
          ...n,
          x: colX[col],
          y: cursorY,
          w: nodeW,
          h,
          labelY: cursorY + h / 2,
          color: resolveTone(n),
        });
        cursorY += h + gap;
      });

      // Dynamic collision-free vertical label spacing (>= 26px vertical separation)
      const minLabelGap = 26;
      for (let i = 1; i < colNodes.length; i++) {
        if (colNodes[i].labelY - colNodes[i - 1].labelY < minLabelGap) {
          colNodes[i].labelY = colNodes[i - 1].labelY + minLabelGap;
        }
      }
      if (colNodes.length > 0 && colNodes[colNodes.length - 1].labelY > svgH - 18) {
        const overflow = colNodes[colNodes.length - 1].labelY - (svgH - 18);
        colNodes[colNodes.length - 1].labelY -= overflow;
        for (let i = colNodes.length - 2; i >= 0; i--) {
          if (colNodes[i + 1].labelY - colNodes[i].labelY < minLabelGap) {
            colNodes[i].labelY = Math.max(padY, colNodes[i + 1].labelY - minLabelGap);
          }
        }
      }

      for (const placed of colNodes) {
        posNodeMap.set(placed.id, placed);
      }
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
      const ribbonH = Math.max(2, Math.min(src.h * srcOutFrac, dst.h * dstInFrac));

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
      const mergedNote =
        node.mergedBreakdown && node.mergedBreakdown.length > 0
          ? `Includes: ${node.mergedBreakdown
              .slice(0, 4)
              .map((m) => `${m.label} (${formatCurrency(m.value, currency, { compact: true })})`)
              .join(", ")}${node.mergedBreakdown.length > 4 ? ` +${node.mergedBreakdown.length - 4} more…` : ""}`
          : undefined;
      return {
        header: node.subtitle ? `${node.label} (${node.subtitle})` : node.label,
        footerNote: mergedNote,
        rows: [
          {
            key: node.id,
            label:
              node.column === 0
                ? "Inflow stream"
                : !flow.collapsedSingleSource && node.column === 1
                  ? "Total clearing"
                  : "Allocation",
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
      const mergedNote =
        link.mergedBreakdown && link.mergedBreakdown.length > 0
          ? `Merged (<1%): ${link.mergedBreakdown
              .slice(0, 4)
              .map((m) => `${m.label} (${m.sharePct}%)`)
              .join(", ")}${link.mergedBreakdown.length > 4 ? "…" : ""}`
          : undefined;
      return {
        header: `${src?.label ?? ""} → ${dst?.label ?? ""}`,
        footerNote: mergedNote,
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
  }, [activeId, layout, currency, theme.primary, flow.collapsedSingleSource]);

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
      <div
        ref={(node) => {
          containerRef.current = node;
          visibilityRef.current = node;
        }}
        data-visible={inView ? "true" : "false"}
        onMouseMove={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          setCursorPt({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            w: rect.width,
            h: rect.height,
          });
        }}
        className="relative min-w-0 max-w-full space-y-3 overflow-hidden"
      >
        <div className="w-full max-w-full overflow-x-auto pb-1">
          <svg
            viewBox="0 0 760 310"
            className="ea-chart-svg h-[300px] w-full min-w-[620px]"
            role="img"
            aria-label={flow.summaryText}
          >
            {/* Column Headers (adapt cleanly when single-source left side is collapsed) */}
            <ChartSvgText
              x={flow.collapsedSingleSource ? "156" : "148"}
              y="12"
              textAnchor="end"
              fill={theme.inkMuted}
              fontSize="10"
              fontWeight="600"
              fontFamily={CHART_FONT_FAMILY}
            >
              {flow.collapsedSingleSource ? "INCOME" : "INCOME SOURCES"}
            </ChartSvgText>
            {!flow.collapsedSingleSource ? (
              <ChartSvgText x="380" y="12" textAnchor="middle" fill={theme.inkMuted} fontSize="10" fontWeight="600" fontFamily={CHART_FONT_FAMILY}>
                CLEARING POOL
              </ChartSvgText>
            ) : null}
            <ChartSvgText
              x={flow.collapsedSingleSource ? "600" : "612"}
              y="12"
              textAnchor="start"
              fill={theme.inkMuted}
              fontSize="10"
              fontWeight="600"
              fontFamily={CHART_FONT_FAMILY}
            >
              CATEGORIES &amp; RESERVE
            </ChartSvgText>

            {/* Cubic Sankey Ribbons */}
            {layout.links.map((link, idx) => {
              const isHighlighted = !highlightedIds || highlightedIds.has(link.id);
              const baseOpacity = isHighlighted ? (highlightedIds ? 0.65 : 0.34) : 0.14;
              return (
                <g key={link.id}>
                  <motion.path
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
                          duration: CHART_DURATIONS.sankeyDrawSec,
                          delay: idx * MOTION.stagger.barStep,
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
                      "cursor-pointer outline-none transition-opacity duration-[var(--duration-small)] focus-visible:stroke-opacity-80"
                    )}
                  />
                  {enabled ? (
                    <path
                      d={link.path}
                      fill="none"
                      stroke="var(--ea-ink)"
                      strokeWidth={Math.max(1.5, Math.min(4, link.strokeWidth * 0.18))}
                      strokeOpacity={isHighlighted ? 0.06 : 0.02}
                      strokeDasharray="8 16"
                      strokeLinecap="round"
                      className="ea-sankey-flow-trace pointer-events-none"
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Nodes & Direct Amount Labels (fade in right after ribbon sweep) */}
            {layout.nodes.map((node) => {
              const isHighlighted = !highlightedIds || highlightedIds.has(node.id);
              return (
                <motion.g
                  key={node.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${node.label}: ${formatCurrency(node.value, currency)} (${node.sharePct}%)`}
                  onMouseEnter={() => setActiveId(node.id)}
                  onFocus={() => setActiveId(node.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onBlur={() => setActiveId(null)}
                  initial={enabled ? { opacity: 0 } : false}
                  whileInView={{ opacity: isHighlighted ? 1 : 0.4 }}
                  viewport={{ once: true, amount: 0.15 }}
                  animate={{ opacity: isHighlighted ? 1 : 0.4 }}
                  transition={
                    enabled
                      ? {
                        duration: MOTION.durations.standard,
                        delay: CHART_DURATIONS.sankeyDrawSec * 0.75,
                        ease: CHART_EASE,
                      }
                      : INSTANT_TRANSITION
                  }
                  className="cursor-pointer outline-none"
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
                      <ChartSvgText
                        x={node.x - 10}
                        y={node.labelY - 3}
                        fill={theme.ink}
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily={CHART_FONT_FAMILY}
                      >
                        {node.label}
                      </ChartSvgText>
                      <ChartSvgText
                        x={node.x - 10}
                        y={node.labelY + 10}
                        fill={theme.inkMuted}
                        fontSize="10.5"
                        fontFamily={CHART_FONT_FAMILY}
                      >
                        {`${node.subtitle ? `${node.subtitle} · ` : ""}${formatCurrency(node.value, currency, { compact: true })} (${node.sharePct}%)`}
                      </ChartSvgText>
                    </g>
                  ) : !flow.collapsedSingleSource && node.column === 1 ? (
                    <g textAnchor="middle">
                      <ChartSvgText
                        x={node.x + node.w / 2}
                        y={node.y + node.h + 15}
                        fill={theme.inkSecondary}
                        fontSize="11"
                        fontWeight="600"
                        fontFamily={CHART_FONT_FAMILY}
                      >
                        {formatCurrency(node.value, currency, { compact: true })}
                      </ChartSvgText>
                    </g>
                  ) : (
                    <g textAnchor="start">
                      <ChartSvgText
                        x={node.x + node.w + 10}
                        y={node.labelY - 3}
                        fill={theme.ink}
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily={CHART_FONT_FAMILY}
                      >
                        {node.label}
                      </ChartSvgText>
                      <ChartSvgText
                        x={node.x + node.w + 10}
                        y={node.labelY + 10}
                        fill={theme.inkMuted}
                        fontSize="10.5"
                        fontFamily={CHART_FONT_FAMILY}
                      >
                        {`${formatCurrency(node.value, currency, { compact: true })} (${node.sharePct}%)${node.mergedBreakdown?.length ? " …" : ""}`}
                      </ChartSvgText>
                    </g>
                  )}
                </motion.g>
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
        <FloatingChartTooltip
          visible={Boolean(activeDetails)}
          x={cursorPt.x}
          y={cursorPt.y}
          containerWidth={cursorPt.w}
          containerHeight={cursorPt.h}
          header={activeDetails?.header}
          rows={activeDetails?.rows ?? []}
          footerNote={activeDetails?.footerNote}
        />
      </div>
    </ChartFrame>
  );
}
