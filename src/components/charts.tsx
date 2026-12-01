"use client";

import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { Currency } from "@/lib/types";
import { money } from "@/lib/format";

// Validated reference palette (see globals.css). Order is fixed – never cycled.
export const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)"];

const axisProps = {
  stroke: "var(--axis)",
  tick: { fill: "var(--muted)", fontSize: 12 },
  tickLine: false,
} as const;

const tooltipStyle = {
  contentStyle: {
    background: "var(--surface)",
    border: "1px solid var(--line)",
    borderRadius: 8,
    fontSize: 12,
    color: "var(--ink)",
  },
  labelStyle: { color: "var(--ink)", fontWeight: 600 },
  itemStyle: { color: "var(--ink)" },
  cursor: { fill: "var(--surface-2)" },
};

const legendProps = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12 },
  formatter: (value: string) => <span style={{ color: "var(--muted)" }}>{value}</span>,
};

export interface SeriesDef {
  key: string;
  label: string;
}

/** Horizontal bars – one or more series, categories on the y-axis. */
export function HBarChart({
  data, series, valueFormat, height = 280, categoryWidth = 140, stacked = false,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  valueFormat?: (v: number) => string;
  height?: number;
  categoryWidth?: number;
  stacked?: boolean;
}) {
  const fmt = valueFormat ?? ((v: number) => String(v));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 4 }} barGap={2} barCategoryGap="22%">
        <CartesianGrid horizontal={false} stroke="var(--grid)" />
        <XAxis type="number" {...axisProps} tickFormatter={fmt} />
        <YAxis type="category" dataKey="name" {...axisProps} axisLine={false} width={categoryWidth} interval={0} />
        <Tooltip {...tooltipStyle} formatter={(v) => fmt(Number(v))} />
        {series.length > 1 && <Legend {...legendProps} />}
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={SERIES[i]}
            stackId={stacked ? "a" : undefined}
            radius={stacked && i < series.length - 1 ? 0 : [0, 4, 4, 0]}
            stroke={stacked ? "var(--surface)" : undefined}
            strokeWidth={stacked ? 2 : 0}
            maxBarSize={22}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Vertical bars over time / categories. */
export function VBarChart({
  data, series, valueFormat, height = 280,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  valueFormat?: (v: number) => string;
  height?: number;
}) {
  const fmt = valueFormat ?? ((v: number) => String(v));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 4 }} barGap={2} barCategoryGap="24%">
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey="name" {...axisProps} />
        <YAxis {...axisProps} axisLine={false} tickFormatter={fmt} width={64} />
        <Tooltip {...tooltipStyle} formatter={(v) => fmt(Number(v))} />
        {series.length > 1 && <Legend {...legendProps} />}
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={SERIES[i]} radius={[4, 4, 0, 0]} maxBarSize={28} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({
  data, series, height = 280,
}: {
  data: Record<string, string | number>[];
  series: SeriesDef[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey="name" {...axisProps} />
        <YAxis {...axisProps} axisLine={false} allowDecimals={false} width={40} />
        <Tooltip {...tooltipStyle} cursor={{ stroke: "var(--axis)", strokeWidth: 1 }} />
        <Legend {...legendProps} />
        {series.map((s, i) => (
          <Line
            key={s.key}
            type="linear"
            dataKey={s.key}
            name={s.label}
            stroke={SERIES[i]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export const compactMoney = (cur: Currency) => (v: number) => money(v, cur, { compact: true });
