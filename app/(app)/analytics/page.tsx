"use client";

import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, TrendingUp } from "lucide-react";
import { demoAnalytics, demoStats } from "@/lib/demo/data";
import { PageHeader } from "@/components/app/page-header";
import { AnimatedBar, Panel, RevealItem, StaggerReveal } from "@/components/app/panel";
import { AnimatedCounter } from "@/components/motion/animated-counter";
import { cn } from "@/lib/utils";

const sources = [
  { name: "YouTube", value: 42, listeners: "173.4k", color: "hsl(173 72% 36%)" },
  { name: "Spotify", value: 31, listeners: "128.0k", color: "hsl(199 80% 42%)" },
  { name: "Apple", value: 17, listeners: "70.2k", color: "hsl(220 14% 55%)" },
  { name: "RSS", value: 10, listeners: "41.3k", color: "hsl(220 14% 78%)" },
];

const devices = [
  { name: "Mobile", value: 48 },
  { name: "Desktop", value: 34 },
  { name: "Tablet", value: 18 },
];

const geo = [
  { country: "United States", pct: 38 },
  { country: "United Kingdom", pct: 14 },
  { country: "Canada", pct: 9 },
  { country: "Germany", pct: 7 },
  { country: "Australia", pct: 6 },
  { country: "India", pct: 5 },
];

const ranges = ["7d", "14d", "30d"] as const;

export default function AnalyticsPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("30d");

  const chart = useMemo(() => {
    const n = range === "7d" ? 7 : range === "14d" ? 14 : 30;
    return demoAnalytics.slice(-n).map((p, i) => ({
      ...p,
      label: p.date.slice(5),
      youtube: Math.round(p.downloads * 0.42),
      spotify: Math.round(p.downloads * 0.31),
      other: Math.round(p.downloads * 0.27),
      // slight phase shift so CTR bars feel natural
      ctrIndex: i,
    }));
  }, [range]);

  const totals = useMemo(() => {
    const downloads = chart.reduce((s, p) => s + p.downloads, 0);
    const watch = chart.reduce((s, p) => s + p.watchTimeHours, 0);
    const avgCtr = chart.reduce((s, p) => s + p.ctr, 0) / chart.length;
    return { downloads, watch, avgCtr };
  }, [chart]);

  const sparkDownloads = chart.map((p) => p.downloads);
  const sparkWatch = chart.map((p) => p.watchTimeHours);
  const sparkCtr = chart.map((p) => p.ctr);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Downloads, watch time, and audience mix across platforms."
        action={
          <div className="flex rounded-lg border border-border bg-card p-1">
            {ranges.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition",
                  range === r
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <StaggerReveal className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RevealItem>
          <Kpi
            label="Downloads"
            value={totals.downloads}
            delta={18.4}
            hint={`vs prior ${range}`}
            spark={sparkDownloads}
            sparkColor="hsl(173 72% 36%)"
          />
        </RevealItem>
        <RevealItem>
          <Kpi
            label="Watch time"
            value={Math.round(totals.watch)}
            suffix=" hrs"
            delta={12.1}
            hint="Total hours"
            spark={sparkWatch}
            sparkColor="hsl(199 80% 42%)"
          />
        </RevealItem>
        <RevealItem>
          <Kpi
            label="Avg CTR"
            value={totals.avgCtr}
            decimals={1}
            suffix="%"
            delta={-0.4}
            hint="Click-through"
            spark={sparkCtr}
            sparkColor="hsl(173 55% 42%)"
          />
        </RevealItem>
        <RevealItem>
          <Kpi
            label="Monthly reach"
            value={demoStats.monthlyDownloads}
            delta={demoStats.growthPercent}
            hint="Rolling 30 days"
            spark={sparkDownloads}
            sparkColor="hsl(199 70% 45%)"
          />
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal className="grid gap-4 xl:grid-cols-3">
        <RevealItem className="xl:col-span-2">
          <Panel glow className="p-5 sm:p-6">
            <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Downloads over time
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Stacked platform mix with total trend line
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-illustration/10 px-2.5 py-1 text-xs font-medium text-illustration">
                <TrendingUp className="size-3.5" />
                +18% growth
              </span>
            </div>

            <div className="mb-4 mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <LegendDot color="hsl(173 72% 36%)" label="YouTube" />
              <LegendDot color="hsl(199 80% 42%)" label="Spotify" />
              <LegendDot color="hsl(220 14% 72%)" label="Other" />
              <LegendDot color="hsl(220 20% 20%)" label="Total" dashed />
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id="ytGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(173 72% 36%)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="hsl(173 72% 36%)" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="spGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(199 80% 42%)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="hsl(199 80% 42%)" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="otGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(220 14% 70%)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="hsl(220 14% 70%)" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="hsl(220 14% 90%)"
                    strokeDasharray="3 6"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "hsl(220 10% 50%)", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={32}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fill: "hsl(220 10% 50%)", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={42}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(173 72% 36% / 0.25)", strokeWidth: 1 }} />
                  <Area
                    type="monotone"
                    dataKey="youtube"
                    stackId="1"
                    stroke="hsl(173 72% 36%)"
                    strokeWidth={1.5}
                    fill="url(#ytGrad)"
                    name="YouTube"
                  />
                  <Area
                    type="monotone"
                    dataKey="spotify"
                    stackId="1"
                    stroke="hsl(199 80% 42%)"
                    strokeWidth={1.5}
                    fill="url(#spGrad)"
                    name="Spotify"
                  />
                  <Area
                    type="monotone"
                    dataKey="other"
                    stackId="1"
                    stroke="hsl(220 14% 65%)"
                    strokeWidth={1.5}
                    fill="url(#otGrad)"
                    name="Other"
                  />
                  <Line
                    type="monotone"
                    dataKey="downloads"
                    stroke="hsl(220 20% 18%)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                    activeDot={{ r: 5, fill: "hsl(220 20% 18%)", strokeWidth: 0 }}
                    name="Total"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="flex h-full flex-col p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Top platforms
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Share of listens</p>

            <div className="mx-auto my-6">
              <PlatformDonut segments={sources} />
            </div>

            <ul className="mt-auto space-y-3">
              {sources.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: s.color }}
                    />
                    {s.name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {s.value}%
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal className="grid gap-4 lg:grid-cols-3">
        <RevealItem>
          <Panel className="p-5 sm:p-6">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-foreground">Watch time</h2>
                <p className="mt-1 text-sm text-muted-foreground">Hours per day</p>
              </div>
              <p className="font-display text-lg font-semibold tabular-nums text-foreground">
                {Math.round(totals.watch).toLocaleString()}
                <span className="ml-1 text-xs font-normal text-muted-foreground">hrs</span>
              </p>
            </div>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wtFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(199 80% 42%)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="hsl(199 80% 42%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="hsl(220 14% 92%)"
                    strokeDasharray="3 6"
                    vertical={false}
                  />
                  <XAxis dataKey="label" hide />
                  <YAxis hide domain={["dataMin - 40", "dataMax + 40"]} />
                  <Tooltip content={<ChartTooltip unit=" hrs" />} />
                  <Area
                    type="monotone"
                    dataKey="watchTimeHours"
                    stroke="hsl(199 80% 42%)"
                    strokeWidth={2.5}
                    fill="url(#wtFill)"
                    name="Watch time"
                    activeDot={{
                      r: 6,
                      fill: "hsl(199 80% 42%)",
                      stroke: "#fff",
                      strokeWidth: 2,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="p-5 sm:p-6">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-foreground">CTR</h2>
                <p className="mt-1 text-sm text-muted-foreground">Daily click rate</p>
              </div>
              <p className="font-display text-lg font-semibold tabular-nums text-foreground">
                {totals.avgCtr.toFixed(1)}
                <span className="ml-0.5 text-xs font-normal text-muted-foreground">%</span>
              </p>
            </div>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chart.slice(-14)}
                  margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="ctrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(173 72% 36%)" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(173 72% 36%)" stopOpacity={0.35} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="hsl(220 14% 92%)"
                    strokeDasharray="3 6"
                    vertical={false}
                  />
                  <XAxis dataKey="label" hide />
                  <YAxis hide domain={[0, "dataMax + 0.8"]} />
                  <Tooltip content={<ChartTooltip unit="%" decimals={2} />} />
                  <Bar
                    dataKey="ctr"
                    fill="url(#ctrGrad)"
                    radius={[6, 6, 2, 2]}
                    name="CTR"
                    maxBarSize={18}
                  />
                  <Line
                    type="monotone"
                    dataKey="ctr"
                    stroke="hsl(173 55% 28%)"
                    strokeWidth={1.5}
                    dot={false}
                    name="Trend"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="p-5 sm:p-6">
            <h2 className="font-display font-semibold text-foreground">Devices</h2>
            <p className="mt-1 text-sm text-muted-foreground">Where people listen</p>
            <ul className="mt-6 space-y-4">
              {devices.map((d) => (
                <li key={d.name}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium text-foreground">{d.name}</span>
                    <span className="tabular-nums text-muted-foreground">{d.value}%</span>
                  </div>
                  <AnimatedBar value={d.value} className="h-2.5" />
                </li>
              ))}
            </ul>
            <div className="mt-8 border-t border-border pt-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Top regions
              </p>
              <ul className="mt-3 space-y-2.5">
                {geo.slice(0, 4).map((g) => (
                  <li
                    key={g.country}
                    className="flex items-center justify-between text-sm text-foreground/80"
                  >
                    <span>{g.country}</span>
                    <span className="tabular-nums text-muted-foreground">{g.pct}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal>
        <RevealItem>
          <Panel className="p-5 sm:p-6">
            <div className="mb-5">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Audience geography
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share of downloads by country
              </p>
            </div>
            <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {geo.map((g) => (
                <div key={g.country}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium text-foreground">{g.country}</span>
                    <span className="tabular-nums text-muted-foreground">{g.pct}%</span>
                  </div>
                  <AnimatedBar value={g.pct * 2.2} className="h-2" />
                </div>
              ))}
            </div>
          </Panel>
        </RevealItem>
      </StaggerReveal>
    </div>
  );
}

function LegendDot({
  color,
  label,
  dashed,
}: {
  color: string;
  label: string;
  dashed?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn("h-0.5 w-4 rounded-full", dashed && "opacity-80")}
        style={{
          background: dashed ? "transparent" : color,
          borderTop: dashed ? `2px dashed ${color}` : undefined,
        }}
      />
      {label}
    </span>
  );
}

function Sparkline({
  data,
  color,
  className,
}: {
  data: number[];
  color: string;
  className?: string;
}) {
  const path = useMemo(() => {
    if (data.length < 2) return "";
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const w = 80;
    const h = 28;
    return data
      .map((v, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - ((v - min) / span) * (h - 4) - 2;
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [data]);

  const area = useMemo(() => {
    if (!path) return "";
    return `${path} L80,28 L0,28 Z`;
  }, [path]);

  return (
    <svg viewBox="0 0 80 28" className={cn("h-7 w-20", className)} aria-hidden>
      <path d={area} fill={color} opacity={0.12} />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlatformDonut({
  segments,
}: {
  segments: { name: string; value: number; color: string }[];
}) {
  const cx = 60;
  const cy = 60;
  const r = 44;
  let angle = 0;

  const arcs = segments.map((s) => {
    const start = angle;
    const sweep = (s.value / 100) * 360;
    const end = angle + sweep;
    angle = end;
    return { ...s, d: describeArc(cx, cy, r, start, end - 0.6) };
  });

  return (
    <div className="relative size-[140px]">
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="hsl(220 14% 92%)"
          strokeWidth="14"
        />
        {arcs.map((a) => (
          <path
            key={a.name}
            d={a.d}
            fill="none"
            stroke={a.color}
            strokeWidth="14"
            strokeLinecap="butt"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display text-xl font-semibold tabular-nums text-foreground">100%</p>
        <p className="text-[10px] text-muted-foreground">coverage</p>
      </div>
    </div>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

function ChartTooltip({
  active,
  payload,
  label,
  unit = "",
  decimals,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>;
  label?: string;
  unit?: string;
  decimals?: number;
}) {
  if (!active || !payload?.length) return null;

  // Prefer unique series; skip duplicate Line+Bar for CTR
  const seen = new Set<string>();
  const rows = payload.filter((p) => {
    const key = String(p.name ?? p.dataKey);
    if (seen.has(key)) return false;
    seen.add(key);
    return p.value != null;
  });

  return (
    <div className="rounded-lg border border-border/80 bg-card/95 px-3 py-2.5 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28)] backdrop-blur-sm">
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <ul className="space-y-1">
        {rows.map((p) => {
          const v = Number(p.value);
          const formatted =
            decimals != null
              ? v.toFixed(decimals)
              : unit === "%"
                ? v.toFixed(2)
                : Math.round(v).toLocaleString();
          return (
            <li key={String(p.name)} className="flex items-center justify-between gap-6 text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span
                  className="size-2 rounded-full"
                  style={{ background: p.color ?? "hsl(173 72% 36%)" }}
                />
                {p.name}
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {formatted}
                {unit}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Kpi({
  label,
  value,
  decimals = 0,
  suffix = "",
  delta,
  hint,
  spark,
  sparkColor,
}: {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  delta: number;
  hint: string;
  spark: number[];
  sparkColor: string;
}) {
  const up = delta >= 0;
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <Sparkline data={spark} color={sparkColor} />
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-foreground">
        <AnimatedCounter value={value} decimals={decimals} />
        {suffix}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 text-xs font-medium",
            up ? "text-illustration" : "text-red-600"
          )}
        >
          {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
          {up ? "+" : ""}
          {delta}%
        </span>
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      </div>
    </Panel>
  );
}
