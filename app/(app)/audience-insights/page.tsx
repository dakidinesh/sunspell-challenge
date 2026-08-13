"use client";

import type { ReactNode } from "react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bug,
  Lightbulb,
  Loader2,
  MessageCircle,
  MessagesSquare,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { WaveformBars } from "@/components/app/workspace-atmosphere";
import { cn } from "@/lib/utils";
import type {
  AudienceInsight,
  YouTubeComment,
  YoutubeUploadedVideo,
} from "@/types";

const FETCH_STAGES = [
  "Connecting to YouTube…",
  "Downloading comments…",
  "Processing replies…",
  "Saving comments…",
];

const ANALYZE_STAGES = [
  "Reading audience feedback…",
  "Finding discussion patterns…",
  "Detecting sentiment…",
  "Ranking valuable comments…",
  "Generating creator insights…",
];

const CATEGORY_LABELS: Record<string, string> = {
  praise: "Praise",
  question: "Questions",
  suggestion: "Suggestions",
  complaint: "Complaints",
  bug_report: "Bug Reports",
  discussion: "Discussions",
  spam: "Spam",
};

export default function AudienceInsightsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
          Loading Audience Insights…
        </div>
      }
    >
      <AudienceInsightsInner />
    </Suspense>
  );
}

function AudienceInsightsInner() {
  const router = useRouter();
  const search = useSearchParams();

  const [videos, setVideos] = useState<YoutubeUploadedVideo[]>([]);
  const [videoId, setVideoId] = useState(search.get("video") || "");
  const [comments, setComments] = useState<YouTubeComment[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(
    {}
  );
  const [insight, setInsight] = useState<AudienceInsight | null>(null);
  const [fetching, setFetching] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const selected = useMemo(
    () => videos.find((v) => v.youtubeVideoId === videoId) ?? null,
    [videos, videoId]
  );

  const commentByYtId = useMemo(() => {
    const map = new Map<string, YouTubeComment>();
    for (const c of comments) map.set(c.youtubeCommentId, c);
    return map;
  }, [comments]);

  useEffect(() => {
    fetch("/api/youtube/videos")
      .then((r) => r.json())
      .then((d) => {
        const list: YoutubeUploadedVideo[] = d.videos ?? [];
        setVideos(list);
        const fromQuery = search.get("video");
        if (fromQuery) setVideoId(fromQuery);
        else if (!videoId && list[0]) setVideoId(list[0].youtubeVideoId);
      })
      .catch(() => setVideos([]))
      .finally(() => setLoadingMeta(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const loadStored = useCallback(async (id: string) => {
    if (!id) {
      setComments([]);
      setCategoryCounts({});
      setInsight(null);
      return;
    }
    const [cRes, iRes] = await Promise.all([
      fetch(`/api/youtube/videos/${encodeURIComponent(id)}/comments`),
      fetch(`/api/youtube/videos/${encodeURIComponent(id)}/audience-insights`),
    ]);
    const cData = await cRes.json();
    setComments(cData.comments ?? []);
    setCategoryCounts(cData.categoryCounts ?? {});
    if (iRes.ok) {
      const iData = await iRes.json();
      setInsight(iData.insight ?? null);
    } else {
      setInsight(null);
    }
  }, []);

  useEffect(() => {
    void loadStored(videoId);
  }, [videoId, loadStored]);

  useEffect(() => {
    if (!fetching && !analyzing) return;
    const stages = fetching ? FETCH_STAGES : ANALYZE_STAGES;
    setStageIndex(0);
    const t = setInterval(() => {
      setStageIndex((i) => (i + 1) % stages.length);
    }, 1600);
    return () => clearInterval(t);
  }, [fetching, analyzing]);

  function selectVideo(id: string) {
    setVideoId(id);
    router.replace(`/audience-insights?video=${encodeURIComponent(id)}`);
  }

  async function fetchComments() {
    if (!videoId) {
      toast.error("Select a YouTube video");
      return;
    }
    setFetching(true);
    try {
      const res = await fetch(
        `/api/youtube/videos/${encodeURIComponent(videoId)}/fetch-comments`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch comments");
      }
      setComments(data.comments ?? []);
      setCategoryCounts(data.categoryCounts ?? {});
      toast.success(`Saved ${data.count ?? data.total ?? 0} comments`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fetch failed");
    } finally {
      setFetching(false);
    }
  }

  async function analyzeComments() {
    if (!videoId) {
      toast.error("Select a YouTube video");
      return;
    }
    if (comments.length === 0) {
      toast.error("Fetch comments first");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch(
        `/api/youtube/videos/${encodeURIComponent(videoId)}/analyze-comments`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed");
      }
      setInsight(data.insight ?? null);
      await loadStored(videoId);
      toast.success("Audience insights ready");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  const stages = fetching ? FETCH_STAGES : ANALYZE_STAGES;
  const busy = fetching || analyzing;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Audience Insights"
        description="Understand what viewers think without reading every comment."
        action={<WaveformBars className="hidden md:flex" bars={8} />}
      />

      <Panel className="space-y-4 p-4 sm:p-5">
        {loadingMeta ? (
          <p className="text-sm text-muted-foreground">Loading uploaded videos…</p>
        ) : videos.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-4">
            <p className="text-sm text-muted-foreground">
              No YouTube uploads yet. Upload a clip or episode, then reconnect
              Google in Settings if you haven&apos;t since comments were added.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" render={<Link href="/exports" />} variant="outline">
                Exports
              </Button>
              <Button size="sm" render={<Link href="/settings" />} variant="outline">
                Settings
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                YouTube video
              </label>
              <select
                value={videoId}
                onChange={(e) => selectVideo(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                {videos.map((v) => (
                  <option key={`${v.source}-${v.sourceId}`} value={v.youtubeVideoId}>
                    {v.title} ({v.source}) — {v.youtubeVideoId}
                  </option>
                ))}
              </select>
              {selected?.youtubeUrl ? (
                <a
                  href={selected.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-illustration hover:underline"
                >
                  Open on YouTube
                </a>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void fetchComments()}
                disabled={busy || !videoId}
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                {fetching ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                {comments.length > 0 ? "Refresh Comments" : "Fetch Comments"}
              </Button>
              <Button
                variant="outline"
                onClick={() => void analyzeComments()}
                disabled={busy || !videoId || comments.length === 0}
              >
                {analyzing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {insight ? "Regenerate Insights" : "Generate Insights"}
              </Button>
              <Badge variant="secondary" className="self-center">
                {comments.length} comments
              </Badge>
            </div>
          </>
        )}
      </Panel>

      {busy ? (
        <Panel className="flex flex-col items-center gap-3 py-16 text-center">
          <WaveformBars bars={12} />
          <p className="text-sm text-muted-foreground">{stages[stageIndex]}</p>
        </Panel>
      ) : null}

      {!busy && comments.length === 0 && videos.length > 0 ? (
        <Panel className="flex flex-col items-center gap-3 py-16 text-center">
          <Users className="size-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">
            Fetch comments from YouTube to get started.
          </p>
        </Panel>
      ) : null}

      {!busy && comments.length > 0 && !insight ? (
        <Panel className="flex flex-col items-center gap-3 py-12 text-center">
          <MessageCircle className="size-8 text-illustration/70" />
          <p className="text-sm text-muted-foreground">
            {comments.length} comments saved. Generate insights to see the
            dashboard.
          </p>
          <Button
            onClick={() => void analyzeComments()}
            className="bg-foreground text-background hover:bg-foreground/90"
          >
            <Sparkles className="size-4" />
            Generate Insights
          </Button>
        </Panel>
      ) : null}

      {!busy && insight ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Audience Summary
            </h2>
            <Panel className="p-5">
              <p className="text-sm leading-relaxed text-foreground/90">
                {insight.summary}
              </p>
            </Panel>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Overall Sentiment
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <SentimentCard
                label="Positive"
                value={insight.positivePercentage}
                icon={<ThumbsUp className="size-4" />}
                tone="positive"
              />
              <SentimentCard
                label="Neutral"
                value={insight.neutralPercentage}
                icon={<MessagesSquare className="size-4" />}
                tone="neutral"
              />
              <SentimentCard
                label="Negative"
                value={insight.negativePercentage}
                icon={<ThumbsDown className="size-4" />}
                tone="negative"
              />
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <ThemeList
              title="What Viewers Loved"
              items={insight.mostLoved}
              empty="No clear praise themes yet."
            />
            <ThemeList
              title="Common Complaints"
              items={insight.complaints}
              empty="No major complaints detected."
            />
            <ThemeList
              title="Frequently Asked Questions"
              items={insight.questions}
              empty="No recurring questions found."
            />
            <ThemeList
              title="Feature Requests"
              items={insight.featureRequests}
              empty="No feature requests surfaced."
            />
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              AI Recommendations
            </h2>
            <Panel className="p-5">
              {insight.recommendations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recommendations yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {insight.recommendations.map((r) => (
                    <li
                      key={r}
                      className="flex gap-2 text-sm text-foreground/90"
                    >
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-illustration" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Top Five Comments
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {insight.topComments.map((t) => {
                const full = commentByYtId.get(t.commentId);
                return (
                  <Panel key={t.commentId} className="flex flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-medium text-foreground">
                        {full?.authorName ?? "Viewer"}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">
                          {full?.likeCount ?? 0} likes
                        </Badge>
                        <Badge variant="outline">
                          {CATEGORY_LABELS[t.category] ||
                            CATEGORY_LABELS[full?.category ?? ""] ||
                            t.category}
                        </Badge>
                        <Badge className="bg-illustration/10 text-illustration">
                          Score {Math.round(t.score)}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground/85">
                      {full?.text ?? "Comment text unavailable."}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground/70">
                        Why it matters:{" "}
                      </span>
                      {t.reason}
                    </p>
                  </Panel>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Comment Categories
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <Panel key={key} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    {key === "bug_report" ? (
                      <Bug className="size-4 text-muted-foreground" />
                    ) : (
                      <MessageCircle className="size-4 text-muted-foreground" />
                    )}
                    {label}
                  </div>
                  <span className="font-display text-lg font-semibold tabular-nums">
                    {categoryCounts[key] ?? 0}
                  </span>
                </Panel>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function SentimentCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: "positive" | "neutral" | "negative";
}) {
  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {icon}
          {label}
        </div>
        <span
          className={cn(
            "font-display text-2xl font-semibold tabular-nums",
            tone === "positive" && "text-illustration",
            tone === "negative" && "text-foreground/70"
          )}
        >
          {value}%
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full",
            tone === "positive" &&
              "bg-gradient-to-r from-illustration to-[hsl(var(--brand-foreground-2))]",
            tone === "neutral" && "bg-muted-foreground/40",
            tone === "negative" && "bg-foreground/30"
          )}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </Panel>
  );
}

function ThemeList({
  title,
  items,
  empty,
}: {
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-foreground">
        {title}
      </h2>
      <Panel className="p-5">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item}
                className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-sm text-foreground/90"
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </section>
  );
}
