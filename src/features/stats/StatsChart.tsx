"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type ChartRow = { label: string; tip: string; prevTip: string; current: number; previous: number };

const formatValue = (kind: "sessions" | "minutes", value: number) => {
  if (kind === "sessions") return `${value} ${value === 1 ? "session" : "sessions"}`;
  return value >= 60 ? `${Math.floor(value / 60)}h${String(Math.round(value % 60)).padStart(2, "0")}` : `${Math.round(value)} min`;
};

function ChartTooltip({ active, payload, kind }: { active?: boolean; payload?: readonly { payload?: unknown }[]; kind: "sessions" | "minutes" }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as ChartRow;
  return (
    <div className="chart-tip">
      <strong>{row.tip}</strong>
      <span>{formatValue(kind, row.current)}</span>
      <small>
        {row.prevTip}: {formatValue(kind, row.previous)}
      </small>
    </div>
  );
}

// Bars = current period, dashed line = same slots of the previous period.
export function StatsChart({ data, kind, label }: { data: ChartRow[]; kind: "sessions" | "minutes"; label: string }) {
  const tickCount = data.length > 14 ? Math.ceil(data.length / 7) : 1;
  return (
    <figure className="chart" aria-label={label}>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval={tickCount - 1} tick={{ fill: "var(--muted)", fontSize: 12 }} />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickFormatter={(v: number) => (kind === "minutes" && v >= 60 ? `${Math.round(v / 60)}h` : String(v))}
          />
          <Tooltip cursor={{ fill: "var(--primary-soft)" }} content={(props) => <ChartTooltip active={props.active} payload={props.payload} kind={kind} />} />
          <Bar dataKey="current" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={800} />
          <Line dataKey="previous" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={2} dot={false} activeDot={{ r: 4 }} animationDuration={800} />
        </ComposedChart>
      </ResponsiveContainer>
      <figcaption className="chart-legend">
        <span><i className="chart-swatch chart-swatch--bar" /> This period</span>
        <span><i className="chart-swatch chart-swatch--line" /> Previous period</span>
      </figcaption>
    </figure>
  );
}
