"use client";

import type { SVGAttributes } from "react";

export const CHART_FONT_FAMILY = "var(--font-sans)";
export const TAKA_FONT_FAMILY = "var(--font-bengali), var(--font-sans)";

/**
 * Splits any string containing `৳` so the Taka symbol renders in Noto Sans Bengali
 * (`--font-bengali`) with full optical weight and baseline while Latin numerals remain in `--font-sans`.
 */
export function renderSvgTextWithTaka(text: string) {
  if (!text.includes("৳")) return text;
  const parts = text.split("৳");
  return parts.map((chunk, idx) => (
    <tspan key={idx} style={{ fontFamily: CHART_FONT_FAMILY }}>
      {idx > 0 ? (
        <tspan
          style={{ fontFamily: TAKA_FONT_FAMILY }}
          fontSize="0.94em"
          dy="0.4"
        >
          ৳
        </tspan>
      ) : null}
      {chunk}
    </tspan>
  ));
}

export interface RechartsTickProps {
  x?: number;
  y?: number;
  payload?: { value?: string | number };
  fill?: string;
  fontSize?: number;
  textAnchor?: "start" | "middle" | "end";
  dx?: number;
  dy?: number;
  formatter?: (value: number) => string;
  stringFormatter?: (value: string | number) => string;
}

export function CurrencyYAxisTick({
  x = 0,
  y = 0,
  payload,
  fill = "var(--ea-ink-muted)",
  fontSize = 11,
  formatter,
}: RechartsTickProps) {
  const num = Number(payload?.value ?? 0);
  const formatted = formatter ? formatter(num) : String(payload?.value ?? "");

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dx={-4}
        dy={4}
        textAnchor="end"
        fill={fill}
        fontSize={fontSize}
        fontFamily={CHART_FONT_FAMILY}
        className="tabular-nums"
      >
        {renderSvgTextWithTaka(formatted)}
      </text>
    </g>
  );
}

export function ChartXAxisTick({
  x = 0,
  y = 0,
  payload,
  fill = "var(--ea-ink-muted)",
  fontSize = 11,
  stringFormatter,
}: RechartsTickProps) {
  const raw = payload?.value ?? "";
  const formatted = stringFormatter ? stringFormatter(raw) : String(raw);

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={12}
        textAnchor="middle"
        fill={fill}
        fontSize={fontSize}
        fontFamily={CHART_FONT_FAMILY}
        className="tabular-nums"
      >
        {formatted}
      </text>
    </g>
  );
}

export function ChartSvgText({
  children,
  fontFamily = CHART_FONT_FAMILY,
  ...props
}: SVGAttributes<SVGTextElement> & { children?: string | number }) {
  const content = String(children ?? "");
  return (
    <text fontFamily={fontFamily} {...props}>
      {renderSvgTextWithTaka(content)}
    </text>
  );
}

/**
 * Recharts ReferenceDot/ReferenceLine label renderer supporting Bengali Taka
 * optical calibration (`--font-bengali`) inside annotated markers and edge clamping.
 */
export function createRechartsTakaLabel(options: {
  text: string;
  fill: string;
  fontSize?: number;
  fontWeight?: number;
  dx?: number;
  dy?: number;
  textAnchor?: "start" | "middle" | "end";
  clampBounds?: { minX?: number; maxX?: number; minY?: number; maxY?: number };
}) {
  const {
    text,
    fill,
    fontSize = 10.5,
    fontWeight = 600,
    dx = 0,
    dy = -10,
    textAnchor,
    clampBounds,
  } = options;

  return function RechartsTakaLabel(props: {
    viewBox?: { x?: number; y?: number; width?: number; height?: number };
  }) {
    const rawX = (props.viewBox?.x ?? 0) + dx;
    const rawY = (props.viewBox?.y ?? 20) + dy;
    const minX = clampBounds?.minX ?? 42;
    const maxX = clampBounds?.maxX ?? 540;
    const minY = clampBounds?.minY ?? 12;
    const maxY = clampBounds?.maxY ?? 360;
    const x = Math.max(minX, Math.min(maxX, rawX));
    const y = Math.max(minY, Math.min(maxY, rawY));
    const resolvedAnchor =
      textAnchor ?? (rawX < minX + 48 ? "start" : rawX > maxX - 56 ? "end" : "middle");

    return (
      <text
        x={x}
        y={y}
        textAnchor={resolvedAnchor}
        fill={fill}
        fontSize={fontSize}
        fontWeight={fontWeight}
        fontFamily={CHART_FONT_FAMILY}
        className="tabular-nums pointer-events-none"
      >
        {renderSvgTextWithTaka(text)}
      </text>
    );
  };
}
