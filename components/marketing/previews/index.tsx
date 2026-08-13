"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { InViewMotion } from "@/components/marketing/motion";

function PreviewShell({
  label,
  trailing,
  children,
}: {
  label: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          {trailing ? <div className="shrink-0">{trailing}</div> : null}
        </div>
        {children}
      </div>
    </InViewMotion>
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

export function AnalyticsSparkPreview() {
  const reduce = useReducedMotion();
  const segments = [
    { label: "YouTube", value: 42, stroke: "hsl(var(--illustration))" },
    { label: "Spotify", value: 33, stroke: "hsl(199 80% 42% / 0.75)" },
    { label: "Apple", value: 25, stroke: "hsl(var(--foreground) / 0.28)" },
  ];
  const cx = 60;
  const cy = 60;
  const r = 42;
  let angle = 0;
  const arcs = segments.map((s) => {
    const start = angle;
    const sweep = (s.value / 100) * 360;
    const end = angle + sweep;
    angle = end;
    return { ...s, start, end, d: describeArc(cx, cy, r, start, end - 0.4) };
  });

  return (
    <PreviewShell
      label="Downloads"
      trailing={<span className="text-xs font-medium text-illustration">+18%</span>}
    >
      <div className="flex items-center gap-4">
        <div className="relative size-[120px] shrink-0">
          <svg viewBox="0 0 120 120" className="size-full" aria-hidden>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="hsl(var(--border))"
              strokeWidth="14"
            />
            {arcs.map((a, i) => (
              <motion.path
                key={a.label}
                d={a.d}
                fill="none"
                stroke={a.stroke}
                strokeWidth="14"
                strokeLinecap="butt"
                initial={reduce ? false : { pathLength: 0, opacity: 0.5 }}
                whileInView={{ pathLength: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 + i * 0.12, duration: 0.7, ease: "easeOut" }}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-display text-lg font-semibold tabular-nums tracking-tight">
              48.2k
            </p>
            <p className="text-[10px] text-muted-foreground">Downloads</p>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {segments.map((s, i) => (
            <motion.li
              key={s.label}
              className="flex items-center justify-between gap-2 text-xs"
              initial={reduce ? false : { opacity: 0, x: 6 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.08 }}
            >
              <span className="flex items-center gap-2 text-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: s.stroke }}
                />
                {s.label}
              </span>
              <span className="tabular-nums text-muted-foreground">{s.value}%</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </PreviewShell>
  );
}

export function RetentionPreview() {
  const reduce = useReducedMotion();
  const points = [100, 94, 88, 81, 72, 64, 55, 48, 44, 41];
  const returning = [100, 96, 91, 86, 80, 74, 68, 62, 58, 55];
  const w = 260;
  const h = 100;
  const toPath = (series: number[]) =>
    series
      .map((y, i) => {
        const x = (i / (series.length - 1)) * w;
        const py = h - (y / 100) * (h - 4) - 2;
        return `${i === 0 ? "M" : "L"}${x},${py}`;
      })
      .join(" ");
  const mainPath = toPath(points);
  const returnPath = toPath(returning);

  return (
    <PreviewShell
      label="Retention"
      trailing={
        <span className="rounded-full border border-illustration/25 bg-illustration/10 px-2 py-0.5 text-[10px] font-medium text-illustration">
          Drop-off 12:40
        </span>
      }
    >
      <svg viewBox={`0 0 ${w} ${h}`} className="h-28 w-full" aria-hidden>
        <motion.path
          d={returnPath}
          fill="none"
          stroke="hsl(var(--foreground) / 0.22)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
        <motion.path
          d={`${mainPath} L${w},${h} L0,${h} Z`}
          fill="hsl(var(--illustration) / 0.12)"
          stroke="none"
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.35, duration: 0.45 }}
        />
        <motion.path
          d={mainPath}
          fill="none"
          stroke="hsl(var(--illustration))"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0.4 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>0:00</span>
        <span>22:00</span>
        <span>end</span>
      </div>
      <div className="mt-2 flex gap-3 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-3 rounded-full bg-illustration" /> All listeners
        </span>
        <span className="flex items-center gap-1">
          <span className="h-px w-3 border-t border-dashed border-foreground/40" /> Returning
        </span>
      </div>
    </PreviewShell>
  );
}

export function AudienceMixPreview() {
  const reduce = useReducedMotion();
  const returning = 64;
  const neu = 36;
  const r = 36;
  const circ = 2 * Math.PI * r;

  return (
    <PreviewShell label="Audience">
      <div className="flex items-center gap-4">
        <div className="relative size-[88px] shrink-0">
          <svg viewBox="0 0 88 88" className="size-full -rotate-90" aria-hidden>
            <circle
              cx="44"
              cy="44"
              r={r}
              fill="none"
              stroke="hsl(var(--border))"
              strokeWidth="10"
            />
            <motion.circle
              cx="44"
              cy="44"
              r={r}
              fill="none"
              stroke="hsl(var(--illustration))"
              strokeWidth="10"
              strokeDasharray={circ}
              initial={reduce ? false : { strokeDashoffset: circ }}
              whileInView={{ strokeDashoffset: circ * (1 - returning / 100) }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
            <circle
              cx="44"
              cy="44"
              r={24}
              fill="none"
              stroke="hsl(199 80% 42% / 0.35)"
              strokeWidth="6"
            />
            <motion.circle
              cx="44"
              cy="44"
              r={24}
              fill="none"
              stroke="hsl(199 80% 42% / 0.75)"
              strokeWidth="6"
              strokeDasharray={2 * Math.PI * 24}
              initial={reduce ? false : { strokeDashoffset: 2 * Math.PI * 24 }}
              whileInView={{
                strokeDashoffset: 2 * Math.PI * 24 * (1 - neu / 100),
              }}
              viewport={{ once: true }}
              transition={{ delay: 0.15, duration: 0.75, ease: "easeOut" }}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-display text-sm font-semibold tabular-nums">{returning}%</p>
            <p className="text-[9px] text-muted-foreground">return</p>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          {[
            { label: "Returning", value: returning, color: "bg-illustration" },
            { label: "New", value: neu, color: "bg-sky-500/70" },
          ].map((row, i) => (
            <div key={row.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-foreground">{row.label}</span>
                <span className="tabular-nums text-muted-foreground">{row.value}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className={`h-full rounded-full ${row.color}`}
                  initial={reduce ? false : { width: 0 }}
                  whileInView={{ width: `${row.value}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + i * 0.12, duration: 0.6 }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </PreviewShell>
  );
}

export function AdvancedAnalyticsPreview() {
  const reduce = useReducedMotion();
  const weeks = [
    { label: "W1", a: 42, b: 28 },
    { label: "W2", a: 48, b: 32 },
    { label: "W3", a: 55, b: 38 },
    { label: "W4", a: 62, b: 44 },
    { label: "W5", a: 58, b: 40 },
    { label: "W6", a: 74, b: 52 },
  ];

  return (
    <PreviewShell
      label="Growth trends"
      trailing={<span className="text-xs font-medium text-illustration">+12% vs usual</span>}
    >
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { l: "Watch time", v: "1.2k h" },
          { l: "CTR", v: "4.8%" },
          { l: "Episodes", v: "36" },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-md border border-border/80 bg-card px-2 py-2 text-center"
          >
            <p className="font-display text-sm font-semibold tabular-nums">{s.v}</p>
            <p className="text-[10px] text-muted-foreground">{s.l}</p>
          </div>
        ))}
      </div>
      <div className="flex h-24 items-end gap-2">
        {weeks.map((w, i) => (
          <div key={w.label} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-16 w-full items-end justify-center gap-0.5">
              <motion.div
                className="w-[45%] origin-bottom rounded-sm bg-illustration/85"
                initial={reduce ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.45 }}
                style={{ height: `${w.a}%` }}
              />
              <motion.div
                className="w-[45%] origin-bottom rounded-sm bg-foreground/20"
                initial={reduce ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.05 + i * 0.05, duration: 0.45 }}
                style={{ height: `${w.b}%` }}
              />
            </div>
            <span className="text-[9px] text-muted-foreground">{w.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-md border border-border/70 bg-card/80 px-3 py-2 text-xs">
        <span className="text-foreground">Cross-platform lift</span>
        <span className="font-medium text-illustration">+9%</span>
      </div>
    </PreviewShell>
  );
}

export function RelativePerfPreview() {
  const reduce = useReducedMotion();
  const rows = [
    { ep: "Ep 42", you: 92, avg: 68 },
    { ep: "Ep 41", you: 78, avg: 68 },
    { ep: "Ep 40", you: 61, avg: 68 },
  ];
  return (
    <PreviewShell
      label="Vs your average"
      trailing={
        <div className="flex gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-sm bg-illustration" /> Episode
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-sm bg-foreground/25" /> Avg
          </span>
        </div>
      }
    >
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={r.ep}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium">{r.ep}</span>
              <span
                className={
                  r.you >= r.avg ? "font-medium text-illustration" : "text-muted-foreground"
                }
              >
                {r.you >= r.avg ? "+" : ""}
                {r.you - r.avg}%
              </span>
            </div>
            <div className="relative h-7 overflow-hidden rounded-md border border-border bg-card">
              <motion.div
                className="absolute inset-y-1 left-1 rounded-sm bg-foreground/20"
                initial={reduce ? false : { width: 0 }}
                whileInView={{ width: `${r.avg}%` }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
              />
              <motion.div
                className="absolute inset-y-1.5 left-1 rounded-sm bg-illustration"
                initial={reduce ? false : { width: 0 }}
                whileInView={{ width: `${r.you}%` }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.55 }}
              />
            </div>
          </div>
        ))}
      </div>
    </PreviewShell>
  );
}

export function AiStudioPreview() {
  const chips = ["Show notes", "Titles", "Thread", "Newsletter", "SEO"];
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setActive((v) => (v + 1) % chips.length);
    }, 1600);
    return () => window.clearInterval(id);
  }, [reduce, chips.length]);

  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {chips.map((c, i) => (
            <span
              key={c}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors duration-300 ${
                i === active
                  ? "bg-illustration text-white"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              {c}
            </span>
          ))}
        </div>
        <div className="space-y-2 rounded-md border border-border bg-card p-3">
          <motion.div
            key={active}
            className="h-2.5 w-3/4 rounded-full bg-illustration/35"
            initial={reduce ? false : { opacity: 0.3, scaleX: 0.7 }}
            animate={{ opacity: 1, scaleX: 1 }}
            style={{ transformOrigin: "left" }}
          />
          <div className="h-2.5 w-full rounded-full bg-muted" />
          <div className="h-2.5 w-5/6 rounded-full bg-muted" />
          <div className="h-2.5 w-2/3 rounded-full bg-muted" />
        </div>
      </div>
    </InViewMotion>
  );
}

function ScoreRing({ label, value }: { label: string; value: number }) {
  const reduce = useReducedMotion();
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - value / 100);

  return (
    <div className="text-center">
      <div className="relative mx-auto flex size-16 items-center justify-center">
        <svg className="absolute inset-0 size-16 -rotate-90" viewBox="0 0 64 64" aria-hidden>
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke="hsl(var(--illustration) / 0.2)"
            strokeWidth="4"
          />
          <motion.circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke="hsl(var(--illustration))"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={reduce ? false : { strokeDashoffset: c }}
            whileInView={{ strokeDashoffset: offset }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <span className="relative font-display text-lg font-semibold tabular-nums">{value}</span>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

export function StrategistPreview() {
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="mb-4 flex justify-center gap-6">
          <ScoreRing label="Content" value={91} />
          <ScoreRing label="Virality" value={84} />
        </div>
        <p className="rounded-md border border-border bg-card px-3 py-2 text-xs italic text-muted-foreground">
          “Start with the constraint — capital, time, or trust.”
        </p>
      </div>
    </InViewMotion>
  );
}

export function ClipTimelinePreview() {
  return (
    <InViewMotion>
      <div className="relative rounded-lg border border-border bg-muted/40 p-4 overflow-hidden">
        <div className="mb-3 flex h-12 items-end gap-0.5">
          {Array.from({ length: 28 }).map((_, i) => (
            <div
              key={i}
              className={`flex-1 rounded-sm ${
                i >= 8 && i <= 11 ? "bg-illustration animate-pulse" : "bg-foreground/15"
              }`}
              style={{ height: `${30 + ((i * 17) % 55)}%` }}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-4 left-[28%] w-0.5 animate-playhead bg-illustration shadow-[0_0_8px_hsl(var(--illustration))]" />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>02:14 – 02:41</span>
          <span className="font-medium text-illustration">Hook clip</span>
        </div>
      </div>
    </InViewMotion>
  );
}

export function ClipTestPreview() {
  const clips = [
    { label: "Quote card", status: "Testing", gradient: "from-teal-600 to-emerald-700" },
    { label: "Cold open", status: "Winner", gradient: "from-sky-600 to-teal-700" },
    { label: "Guest reaction", status: "Queued", gradient: "from-slate-600 to-slate-800" },
  ];
  return (
    <InViewMotion>
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3">
        {clips.map((c, i) => (
          <motion.div
            key={c.label}
            className="overflow-hidden rounded-md border border-border bg-card"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <div className={`aspect-[4/3] bg-gradient-to-br ${c.gradient} relative`}>
              <div className="absolute inset-0 flex items-center justify-center gap-0.5 px-2">
                {Array.from({ length: 8 }).map((_, j) => (
                  <div
                    key={j}
                    className="w-0.5 rounded-full bg-white/50"
                    style={{ height: `${30 + ((j * 13) % 40)}%` }}
                  />
                ))}
              </div>
              <span
                className={`absolute top-1.5 right-1.5 rounded-full px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide ${
                  c.status === "Winner"
                    ? "bg-teal-300 text-teal-950"
                    : c.status === "Testing"
                      ? "bg-amber-200 text-amber-900"
                      : "bg-white/20 text-white"
                }`}
              >
                {c.status === "Winner" ? "A" : c.status === "Testing" ? "B" : "…"}
              </span>
            </div>
            <p className="truncate px-1.5 py-1.5 text-[10px] font-medium text-foreground">
              {c.label}
            </p>
          </motion.div>
        ))}
      </div>
    </InViewMotion>
  );
}

export function ClipShipPreview() {
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="mb-3 aspect-video overflow-hidden rounded-md bg-gradient-to-br from-teal-700 to-sky-800">
          <div className="flex h-full items-end bg-[linear-gradient(transparent,rgba(0,0,0,0.35))] p-3">
            <p className="text-left text-xs font-medium text-white/90">Promote to main episode</p>
          </div>
        </div>
        <div className="flex gap-2">
          {["YouTube", "Shorts", "Reels"].map((p) => (
            <span
              key={p}
              className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] text-muted-foreground"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </InViewMotion>
  );
}

export function HostReadPreview() {
  const reduce = useReducedMotion();
  return (
    <InViewMotion>
      <div className="overflow-hidden rounded-lg border border-border bg-muted/40">
        <div className="flex items-center justify-between border-b border-border bg-card/80 px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Sponsor script
          </p>
          <span className="rounded-full bg-illustration/15 px-2 py-0.5 text-[10px] font-medium text-illustration">
            18:20 mid-roll
          </span>
        </div>
        <div className="flex h-10 items-end gap-0.5 bg-[#0c1214] px-3 py-2">
          {Array.from({ length: 24 }).map((_, i) => (
            <motion.div
              key={i}
              className={`flex-1 rounded-sm origin-bottom ${
                i >= 10 && i <= 14 ? "bg-amber-400" : "bg-teal-400/50"
              }`}
              initial={reduce ? false : { scaleY: 0.3 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.02 }}
              style={{ height: `${28 + ((i * 17) % 60)}%` }}
            />
          ))}
        </div>
        <div className="space-y-2 p-3">
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Host-read block
            </p>
            <p className="mt-1 text-xs leading-relaxed text-foreground">
              “This episode is brought to you by…” — keep under 45s, tie to theme.
            </p>
          </div>
          <div className="flex gap-2 text-[10px] text-muted-foreground">
            <span className="rounded border border-border bg-card px-2 py-1">Cue: 18:20</span>
            <span className="rounded border border-border bg-card px-2 py-1">Max 45s</span>
          </div>
        </div>
      </div>
    </InViewMotion>
  );
}

export function AudienceTargetPreview() {
  const reduce = useReducedMotion();
  const dots = [
    [18, 30],
    [42, 22],
    [68, 38],
    [28, 58],
    [55, 62],
    [78, 55],
    [35, 42],
    [62, 28],
  ];
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-3">
        <div className="relative mb-3 h-28 overflow-hidden rounded-md border border-border bg-card">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,hsl(var(--illustration)/0.18),transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,hsl(199_80%_42%/0.15),transparent_50%)]" />
          {dots.map(([x, y], i) => (
            <motion.span
              key={i}
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-illustration shadow-[0_0_8px_hsl(var(--illustration)/0.5)]"
              style={{ left: `${x}%`, top: `${y}%` }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
            />
          ))}
          <div className="absolute bottom-2 left-2 right-2 flex gap-1">
            {[
              { l: "Founders", w: 72 },
              { l: "Ops", w: 48 },
              { l: "SaaS", w: 60 },
            ].map((s, i) => (
              <div key={s.l} className="flex-1">
                <div className="mb-0.5 text-[8px] text-muted-foreground">{s.l}</div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-illustration"
                    initial={reduce ? false : { width: 0 }}
                    whileInView={{ width: `${s.w}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.08 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Matched from listener topics</p>
      </div>
    </InViewMotion>
  );
}

export function SponsorFitPreview() {
  const reduce = useReducedMotion();
  const sponsors = [
    { name: "Notion", fit: 92, mark: "No" },
    { name: "Linear", fit: 88, mark: "Li" },
    { name: "Vercel", fit: 71, mark: "▲" },
  ];
  return (
    <InViewMotion>
      <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
        {sponsors.map((s, i) => (
          <motion.div
            key={s.name}
            className="flex items-center gap-3 rounded-md border border-border bg-card p-2.5"
            initial={{ opacity: 0, x: 8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-illustration/15 font-display text-xs font-bold text-illustration">
              {s.mark}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{s.name}</span>
                <span className="text-xs text-illustration">{s.fit}% fit</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full rounded-full bg-illustration"
                  initial={reduce ? false : { width: 0 }}
                  whileInView={{ width: `${s.fit}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.15 + i * 0.08, duration: 0.55 }}
                />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </InViewMotion>
  );
}

export function SyncPreview() {
  const reduce = useReducedMotion();
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex items-center justify-center gap-3 py-4">
          <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium">
            YouTube
          </div>
          <motion.div
            className="h-px w-8 origin-left bg-illustration"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          />
          <div className="rounded-lg border border-illustration/40 bg-illustration/10 px-3 py-2 text-xs font-medium text-illustration">
            PodcastOS
          </div>
          <motion.div
            className="h-px w-8 origin-left bg-illustration"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          />
          <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium">
            RSS
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">Synced · 2 min ago</p>
      </div>
    </InViewMotion>
  );
}

export function IntegrationsPreview() {
  const names = ["Spotify", "Apple", "Buzzsprout", "Megaphone", "Transistor", "Captivate"];
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <div className="grid grid-cols-3 gap-2">
          {names.map((n, i) => (
            <motion.div
              key={n}
              className="flex aspect-square flex-col items-center justify-center rounded-lg border border-border bg-card text-center"
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
            >
              <span className="text-xs font-semibold">{n.slice(0, 2)}</span>
              <span className="mt-1 text-[9px] text-muted-foreground">{n}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </InViewMotion>
  );
}

export function UploadDropPreview() {
  const reduce = useReducedMotion();
  return (
    <InViewMotion>
      <div className="rounded-lg border border-dashed border-illustration/40 bg-illustration/5 p-6 text-center">
        <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-illustration/15 text-illustration">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
            <path
              d="M12 16V4M12 4l-4 4M12 4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-foreground">Drop MP4 / MP3</p>
        <div className="mx-auto mt-4 h-1.5 w-3/4 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-illustration"
            initial={reduce ? { width: "66%" } : { width: "8%" }}
            animate={reduce ? { width: "66%" } : { width: ["12%", "78%", "45%", "90%"] }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
            }
          />
        </div>
      </div>
    </InViewMotion>
  );
}

export function TranscriptBlocksPreview() {
  return (
    <InViewMotion>
      <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
        {["Title", "Summary", "Transcript"].map((label, i) => (
          <div key={label} className="space-y-1.5">
            <p className="text-xs font-medium text-foreground">{label}</p>
            <div className="flex flex-col gap-1">
              <motion.div
                className="h-2 origin-left rounded-full bg-illustration/40"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.45 }}
                style={{ width: i === 0 ? "50%" : "100%" }}
              />
              {i > 0 ? (
                <motion.div
                  className="h-2 w-4/5 origin-left rounded-full bg-illustration/25"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.15 + i * 0.1, duration: 0.45 }}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </InViewMotion>
  );
}

export function PlatformsQueuePreview() {
  const steps = [
    { name: "YouTube", status: "done" },
    { name: "Spotify", status: "done" },
    { name: "Apple", status: "active" },
    { name: "RSS", status: "pending" },
  ];
  return (
    <InViewMotion>
      <div className="rounded-lg border border-border bg-muted/40 p-3">
        <div className="mb-3 flex items-center gap-1">
          {steps.map((s, i) => (
            <div key={s.name} className="flex flex-1 items-center gap-1">
              <motion.div
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  s.status === "done"
                    ? "bg-illustration text-white"
                    : s.status === "active"
                      ? "bg-illustration/20 text-illustration ring-2 ring-illustration/40"
                      : "bg-muted text-muted-foreground"
                }`}
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                {s.status === "done" ? "✓" : i + 1}
              </motion.div>
              {i < steps.length - 1 ? (
                <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full bg-illustration"
                    initial={{ width: 0 }}
                    whileInView={{ width: s.status === "done" ? "100%" : "40%" }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + i * 0.1, duration: 0.4 }}
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <ul className="space-y-1.5">
          {steps.map((s, i) => (
            <motion.li
              key={s.name}
              className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-1.5 text-xs"
              initial={{ opacity: 0, y: 4 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.06 }}
            >
              <span className="font-medium">{s.name}</span>
              <span
                className={
                  s.status === "done"
                    ? "text-illustration"
                    : s.status === "active"
                      ? "text-amber-600"
                      : "text-muted-foreground"
                }
              >
                {s.status === "done" ? "Published" : s.status === "active" ? "Queued" : "Waiting"}
              </span>
            </motion.li>
          ))}
        </ul>
      </div>
    </InViewMotion>
  );
}

const testimonialGradients = [
  "from-teal-600 to-sky-700",
  "from-emerald-600 to-teal-800",
  "from-sky-600 to-indigo-700",
];

export function TestimonialCardPreview({
  quote,
  name,
  role,
  index = 0,
}: {
  quote: string;
  name: string;
  role: string;
  index?: number;
}) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);
  const gradient = testimonialGradients[index % testimonialGradients.length];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-muted/30">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden opacity-40">
        <div className="flex h-full items-end gap-0.5 px-3 pt-4">
          {Array.from({ length: 32 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-sm bg-illustration/50"
              style={{ height: `${20 + ((i * 19 + index * 7) % 70)}%` }}
            />
          ))}
        </div>
      </div>
      <div className="relative flex flex-1 flex-col gap-5 p-6 pt-8">
        <div className="flex items-center gap-2">
          <div
            className={`flex size-10 items-center justify-center rounded-full bg-gradient-to-br ${gradient} font-display text-sm font-bold text-white shadow-sm`}
          >
            {initials}
          </div>
          <span className="rounded-full border border-illustration/25 bg-illustration/10 px-2 py-0.5 text-[10px] font-medium text-illustration">
            Verified creator
          </span>
        </div>
        <p className="text-pretty text-base leading-relaxed text-foreground">{quote}</p>
        <footer className="mt-auto border-t border-border pt-4">
          <p className="font-display font-semibold text-base text-foreground">{name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{role}</p>
        </footer>
      </div>
    </div>
  );
}

const platformGlyphStyles: Record<string, string> = {
  Spotify: "from-emerald-500 to-emerald-700",
  YouTube: "from-rose-500 to-rose-700",
  Apple: "from-fuchsia-500 to-violet-700",
  RSS: "from-orange-500 to-amber-600",
  Megaphone: "from-sky-500 to-blue-700",
  Buzzsprout: "from-teal-500 to-cyan-700",
  Transistor: "from-indigo-500 to-slate-700",
  Captivate: "from-violet-500 to-purple-700",
};

export function PlatformGlyph({ name }: { name: string }) {
  const gradient = platformGlyphStyles[name] ?? "from-teal-500 to-sky-700";
  const mark = name.slice(0, 2).toUpperCase();
  return (
    <div className="flex w-[88px] shrink-0 flex-col items-center gap-2.5">
      <div
        className={`relative flex size-[72px] items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} shadow-[0_8px_24px_-6px_rgba(15,23,42,0.35)] ring-1 ring-white/20`}
      >
        <div className="absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.35),transparent_55%)]" />
        <span className="relative font-display text-lg font-bold tracking-tight text-white">
          {mark}
        </span>
        <svg
          className="absolute bottom-2 right-2 size-4 text-white/50"
          viewBox="0 0 16 16"
          aria-hidden
        >
          <path
            d="M2 8h2l2-4 3 8 2-4h3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className="text-center font-medium text-muted-foreground text-sm leading-tight">
        {name}
      </span>
    </div>
  );
}
