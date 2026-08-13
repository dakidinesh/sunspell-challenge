"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, Radio, Sparkles } from "lucide-react";
import {
  demoActivity,
  demoAnalytics,
  demoNotifications,
  demoQueue,
  demoStats,
} from "@/lib/demo/data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/motion/animated-counter";
import { PageHeader } from "@/components/app/page-header";
import {
  AnimatedBar,
  Panel,
  RevealItem,
  SoftPop,
  StaggerReveal,
} from "@/components/app/panel";
import { EpisodeThumb } from "@/components/app/list-thumb";
import { WaveformBars } from "@/components/app/workspace-atmosphere";
import { cn } from "@/lib/utils";
import type { Episode } from "@/types";

const CHART = "#0f766e";

export default function DashboardPage() {
  const [latest, setLatest] = useState<Episode[]>([]);
  const chart = demoAnalytics.slice(-14);

  useEffect(() => {
    fetch("/api/episodes")
      .then((r) => r.json())
      .then((d) => {
        const list: Episode[] = d.episodes ?? [];
        const sorted = [...list].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setLatest(sorted.slice(0, 5));
      });
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your podcast workspace at a glance."
        action={
          <Button
            render={<Link href="/ai-studio" />}
            variant="secondary"
            className="font-medium"
          >
            <Sparkles className="size-3.5" />
            Open AI Studio
          </Button>
        }
      />

      <StaggerReveal className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <RevealItem>
          <SoftPop>
            <Panel glow interactive className="p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-illustration/25 bg-illustration/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-illustration">
                    <Radio className="size-3 animate-pulse" />
                    Studio pulse
                  </div>
                  <h2 className="mt-4 text-balance font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    Keep shipping episodes that retain.
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    Track downloads, queue publishes, and spin up AI assets without leaving the
                    workspace.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      render={<Link href="/upload" />}
                      className="bg-foreground text-background hover:bg-foreground/90"
                    >
                      Upload episode
                    </Button>
                    <Button
                      render={<Link href="/analytics" />}
                      variant="ghost"
                      className="bg-foreground/5 text-foreground/70 hover:bg-foreground/10 hover:text-foreground"
                    >
                      View analytics
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="rounded-xl border border-border/80 bg-muted/50 px-5 py-4">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Signal
                  </p>
                  <WaveformBars className="mt-3 h-12 w-36" bars={16} />
                </div>
              </div>
            </Panel>
          </SoftPop>
        </RevealItem>

        <RevealItem>
          <Panel interactive className="flex h-full flex-col justify-between p-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Storage
              </p>
              <p className="mt-3 font-display text-3xl font-semibold tabular-nums text-foreground">
                {demoStats.storageUsedGb}
                <span className="text-lg font-normal text-muted-foreground">
                  /{demoStats.storageLimitGb} GB
                </span>
              </p>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>Used</span>
                <span className="tabular-nums">
                  {Math.round((demoStats.storageUsedGb / demoStats.storageLimitGb) * 100)}%
                </span>
              </div>
              <AnimatedBar
                value={(demoStats.storageUsedGb / demoStats.storageLimitGb) * 100}
              />
            </div>
          </Panel>
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <RevealItem>
          <Kpi label="Episodes published" value={demoStats.episodesPublished} accent="teal" />
        </RevealItem>
        <RevealItem>
          <Kpi label="Monthly downloads" value={demoStats.monthlyDownloads} accent="sky" />
        </RevealItem>
        <RevealItem>
          <Kpi
            label="Growth"
            value={demoStats.growthPercent}
            suffix="%"
            decimals={1}
            accent="teal"
          />
        </RevealItem>
        <RevealItem>
          <Kpi label="Revenue" value={demoStats.revenue} prefix="$" accent="sky" />
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal className="grid gap-4 xl:grid-cols-3">
        <RevealItem className="xl:col-span-2">
          <Panel glow className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-semibold text-foreground">Performance</h2>
              <Badge variant="secondary" className="text-muted-foreground">
                Last 14 days
              </Badge>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart}>
                  <defs>
                    <linearGradient id="dl" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={CHART} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <YAxis hide />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="downloads"
                    stroke={CHART}
                    fill="url(#dl)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="h-full p-5">
            <h2 className="mb-4 font-display font-semibold text-foreground">Notifications</h2>
            <ul className="space-y-2.5">
              {demoNotifications.map((n) => (
                <li
                  key={n.id}
                  className="rounded-lg border border-border/70 bg-muted/40 p-3 transition hover:border-illustration/30 hover:bg-illustration/5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    {!n.read ? (
                      <span className="mt-1 size-1.5 shrink-0 animate-pulse rounded-full bg-illustration" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{n.body}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground/70">{n.time}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </RevealItem>
      </StaggerReveal>

      <StaggerReveal className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <RevealItem>
          <Panel className="h-full p-5">
            <h2 className="mb-4 font-display font-semibold text-foreground">Recent activity</h2>
            <ul className="space-y-4">
              {demoActivity.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="relative mt-1.5 flex size-2 shrink-0">
                    <span className="absolute inset-0 animate-ping rounded-full bg-[hsl(var(--brand-foreground-2)/0.4)]" />
                    <span className="relative size-2 rounded-full bg-[hsl(var(--brand-foreground-2))]" />
                  </span>
                  <div>
                    <p className="text-foreground/80">{a.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{a.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="h-full p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-semibold text-foreground">Latest episodes</h2>
              <Button
                render={<Link href="/episodes" />}
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
              >
                View all
              </Button>
            </div>
            <ul className="space-y-2">
              {latest.length === 0 ? (
                <li className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-sm text-muted-foreground">
                  No episodes yet. Upload your first one.
                </li>
              ) : (
                latest.map((ep) => (
                  <li key={ep.id}>
                    <Link
                      href={`/episodes/${ep.id}`}
                      className="group flex items-center gap-3 rounded-lg border border-border/60 p-2.5 transition hover:border-illustration/30 hover:bg-illustration/5"
                    >
                      <EpisodeThumb
                        gradient={ep.thumbnailGradient}
                        mediaType={ep.mediaType}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {ep.title}
                        </p>
                        <p className="text-xs capitalize text-muted-foreground">{ep.status}</p>
                      </div>
                      <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-muted-foreground/40 transition group-hover:text-illustration" />
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="h-full p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display font-semibold text-foreground">Publishing queue</h2>
              <Button
                render={<Link href="/publishing" />}
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
              >
                Manage
              </Button>
            </div>
            <ul className="space-y-2.5">
              {demoQueue.map((q) => (
                <li
                  key={q.id}
                  className="rounded-lg border border-border/70 bg-muted/30 p-3 text-sm"
                >
                  <p className="font-medium text-foreground">{q.episodeTitle}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{q.platform}</span>
                    <Badge className="border-0 bg-illustration/15 capitalize text-illustration">
                      {q.status}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </RevealItem>
      </StaggerReveal>
    </div>
  );
}

function Kpi({
  label,
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  accent = "teal",
}: {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  accent?: "teal" | "sky";
}) {
  const accents = {
    teal: "from-illustration/15 to-transparent",
    sky: "from-[hsl(var(--brand-foreground-2)/0.15)] to-transparent",
  };

  return (
    <Panel interactive className="p-5">
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-90",
          accents[accent]
        )}
      />
      <div className="relative">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-3 font-display text-2xl font-semibold tabular-nums text-foreground">
          {prefix}
          <AnimatedCounter value={value} decimals={decimals} />
          {suffix}
        </p>
      </div>
    </Panel>
  );
}

const tooltipStyle = {
  background: "oklch(0.995 0.002 240)",
  border: "1px solid oklch(0.86 0.01 250)",
  borderRadius: 10,
  color: "oklch(0.18 0.02 250)",
};
