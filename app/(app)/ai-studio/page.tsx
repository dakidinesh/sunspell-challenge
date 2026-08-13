"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Heart,
  ImageIcon,
  Loader2,
  Play,
  RefreshCw,
  Scissors,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { EpisodeThumb } from "@/components/app/list-thumb";
import { WaveformBars } from "@/components/app/workspace-atmosphere";
import type {
  AiAssetType,
  Clip,
  Episode,
  EpisodeChapter,
  EpisodeSummary,
  StrategistReport,
  ThumbnailImage,
  TranscriptSegment,
} from "@/types";
import { cn } from "@/lib/utils";

const STORED_TYPES = new Set(["transcript", "chapters", "timestamps"]);

const MARKETING_TYPES = new Set<string>([
  "show_notes",
  "titles",
  "descriptions",
  "seo_keywords",
  "blog_post",
  "twitter_thread",
  "linkedin_post",
  "newsletter",
  "youtube_description",
  "hashtags",
]);

const generators = [
  { id: "transcript", label: "Transcript" },
  { id: "chapters", label: "Chapters" },
  { id: "show_notes", label: "Show notes" },
  { id: "titles", label: "Titles" },
  { id: "descriptions", label: "Descriptions" },
  { id: "seo_keywords", label: "SEO keywords" },
  { id: "blog_post", label: "Blog post" },
  { id: "twitter_thread", label: "Twitter thread" },
  { id: "linkedin_post", label: "LinkedIn post" },
  { id: "newsletter", label: "Newsletter" },
  { id: "youtube_description", label: "YouTube description" },
  { id: "hashtags", label: "Hashtags" },
  { id: "clips", label: "Clips" },
  { id: "thumbnails", label: "Thumbnails" },
  { id: "timestamps", label: "Timestamps" },
  { id: "strategist", label: "Content Strategist" },
];

function formatTs(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatDuration(seconds: number) {
  if (!seconds || seconds < 1) return "—";
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function AiStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
          Loading AI Studio…
        </div>
      }
    >
      <AiStudioInner />
    </Suspense>
  );
}

function AiStudioInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodeId, setEpisodeId] = useState<string>("");
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [episodeLoading, setEpisodeLoading] = useState(false);
  const [active, setActive] = useState("show_notes");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<StrategistReport | null>(null);
  const [strategistLoading, setStrategistLoading] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [clipsLoading, setClipsLoading] = useState(false);
  const [previewClip, setPreviewClip] = useState<Clip | null>(null);
  const [thumbnailImages, setThumbnailImages] = useState<ThumbnailImage[]>([]);
  const [thumbnailsLoading, setThumbnailsLoading] = useState(false);

  const isStored = STORED_TYPES.has(active);
  const isClips = active === "clips";
  const isThumbnails = active === "thumbnails";
  const isStrategist = active === "strategist";
  const hasTranscript = Boolean(
    selectedEpisode?.transcript?.trim() || selectedEpisode?.summary?.tldr
  );
  const cachedMarketing =
    MARKETING_TYPES.has(active) &&
    selectedEpisode?.aiAssets?.[active as AiAssetType]
      ? selectedEpisode.aiAssets[active as AiAssetType]!
      : "";
  const hasCachedMarketing = Boolean(cachedMarketing);

  // #region agent log
  useEffect(() => {
    fetch('http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0936d9'},body:JSON.stringify({sessionId:'0936d9',runId:'pre-check',hypothesisId:'C',location:'ai-studio/page.tsx:active-tab',message:'Active generator tab',data:{active,isClips,isStored,episodeId,clipCount:clips.length,clipsLoading},timestamp:Date.now()})}).catch(()=>{});
  }, [active, isClips, isStored, episodeId, clips.length, clipsLoading]);
  // #endregion

  useEffect(() => {
    fetch("/api/episodes")
      .then(async (r) => {
        const text = await r.text();
        // #region agent log
        fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "0936d9",
          },
          body: JSON.stringify({
            sessionId: "0936d9",
            runId: "pre-fix",
            hypothesisId: "A",
            location: "ai-studio/page.tsx:episodes-fetch",
            message: "episodes list raw response",
            data: {
              status: r.status,
              ok: r.ok,
              contentType: r.headers.get("content-type"),
              bodyLen: text.length,
              bodyPreview: text.slice(0, 180),
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        let d: { episodes?: Episode[]; error?: string } = {};
        try {
          d = text ? JSON.parse(text) : {};
        } catch (err) {
          // #region agent log
          fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Debug-Session-Id": "0936d9",
            },
            body: JSON.stringify({
              sessionId: "0936d9",
              runId: "pre-fix",
              hypothesisId: "E",
              location: "ai-studio/page.tsx:episodes-json-fail",
              message: "episodes JSON parse failed",
              data: {
                error: String(err),
                bodyLen: text.length,
                bodyPreview: text.slice(0, 180),
              },
              timestamp: Date.now(),
            }),
          }).catch(() => {});
          // #endregion
          return;
        }
        const list: Episode[] = d.episodes ?? [];
        setEpisodes(list);
        const fromQuery = search.get("episode");
        setEpisodeId(fromQuery || list[0]?.id || "");
      })
      .catch((err) => {
        // #region agent log
        fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "0936d9",
          },
          body: JSON.stringify({
            sessionId: "0936d9",
            runId: "pre-fix",
            hypothesisId: "E",
            location: "ai-studio/page.tsx:episodes-fetch-err",
            message: "episodes fetch network error",
            data: { error: String(err) },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
      });
  }, [search]);

  const loadEpisode = useCallback(async (id: string) => {
    if (!id) {
      setSelectedEpisode(null);
      return null;
    }
    setEpisodeLoading(true);
    try {
      const res = await fetch(`/api/episodes?id=${encodeURIComponent(id)}`);
      const data = await res.json();
      const episode: Episode | null = data.episode ?? null;
      setSelectedEpisode(episode);
      return episode;
    } finally {
      setEpisodeLoading(false);
    }
  }, []);

  useEffect(() => {
    setOutput("");
    void loadEpisode(episodeId);
  }, [episodeId, loadEpisode]);

  useEffect(() => {
    setReport(selectedEpisode?.strategistReport ?? null);
  }, [selectedEpisode?.id, selectedEpisode?.strategistReport]);

  useEffect(() => {
    if (isStored || !MARKETING_TYPES.has(active)) return;
    const cached = selectedEpisode?.aiAssets?.[active as AiAssetType] ?? "";
    setOutput(cached);
  }, [active, selectedEpisode, isStored]);

  useEffect(() => {
    if (!episodeId) {
      setClips([]);
      return;
    }
    setClipsLoading(true);
    fetch(`/api/episodes/${encodeURIComponent(episodeId)}/clips`)
      .then(async (r) => {
        const d = await r.json();
        // #region agent log
        fetch('http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0936d9'},body:JSON.stringify({sessionId:'0936d9',runId:'pre-check',hypothesisId:'A',location:'ai-studio/page.tsx:clips-fetch',message:'Clips API response',data:{episodeId,status:r.status,ok:r.ok,clipCount:(d.clips??[]).length,readyCount:(d.clips??[]).filter((c:Clip)=>c.exportStatus==='ready'&&c.exportedVideoUrl).length,sampleIds:(d.clips??[]).slice(0,3).map((c:Clip)=>c.id),error:d.error??null},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        setClips(d.clips ?? []);
      })
      .catch((err) => {
        // #region agent log
        fetch('http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0936d9'},body:JSON.stringify({sessionId:'0936d9',runId:'pre-check',hypothesisId:'D',location:'ai-studio/page.tsx:clips-fetch-err',message:'Clips fetch failed',data:{episodeId,error:String(err)},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        setClips([]);
      })
      .finally(() => setClipsLoading(false));
  }, [episodeId]);

  useEffect(() => {
    if (!episodeId) {
      setThumbnailImages([]);
      return;
    }
    setThumbnailsLoading(true);
    fetch(
      `/api/thumbnails?sourceType=episode&episodeId=${encodeURIComponent(episodeId)}`
    )
      .then(async (r) => {
        const text = await r.text();
        // #region agent log
        fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "0936d9",
          },
          body: JSON.stringify({
            sessionId: "0936d9",
            runId: "pre-fix",
            hypothesisId: "B",
            location: "ai-studio/page.tsx:thumbnails-fetch",
            message: "thumbnails raw response",
            data: {
              episodeId,
              status: r.status,
              ok: r.ok,
              contentType: r.headers.get("content-type"),
              bodyLen: text.length,
              bodyPreview: text.slice(0, 120),
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        try {
          const d = text ? JSON.parse(text) : {};
          setThumbnailImages(d.images ?? []);
        } catch {
          setThumbnailImages([]);
        }
      })
      .catch(() => setThumbnailImages([]))
      .finally(() => setThumbnailsLoading(false));
  }, [episodeId]);

  useEffect(() => {
    if (search.get("strategist") !== "1" || !episodeId) return;
    setActive("strategist");
    if (!selectedEpisode || selectedEpisode.id !== episodeId) return;
    if (selectedEpisode.strategistReport) return;
    void runStrategist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeId, search, selectedEpisode]);

  const selected = useMemo(
    () => selectedEpisode ?? episodes.find((e) => e.id === episodeId) ?? null,
    [selectedEpisode, episodes, episodeId]
  );

  async function generate() {
    if (!episodeId) return;

    if (isStrategist) {
      await runStrategist();
      return;
    }

    if (isClips) {
      router.push(`/clips?episode=${encodeURIComponent(episodeId)}`);
      return;
    }

    if (isThumbnails) {
      router.push(`/thumbnails?episode=${encodeURIComponent(episodeId)}`);
      return;
    }

    if (isStored) {
      setLoading(true);
      try {
        await loadEpisode(episodeId);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setOutput("");
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: active,
          episodeId,
          title: selected?.title,
        }),
      });
      const data = await res.json();
      const content = data.content ?? "";
      setOutput(content);
      if (MARKETING_TYPES.has(active) && content) {
        setSelectedEpisode((prev) =>
          prev
            ? {
                ...prev,
                aiAssets: {
                  ...(prev.aiAssets ?? {}),
                  [active as AiAssetType]: content,
                },
              }
            : prev
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function runStrategist() {
    if (!episodeId) {
      toast.error("Select an episode to analyze.");
      return;
    }
    if (!selectedEpisode?.transcript?.trim() && !selectedEpisode?.summary?.tldr) {
      toast.error("This episode has no transcript yet. Upload and process it first.");
      return;
    }
    setStrategistLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "strategist", episodeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed");
      }
      if (!data.report) {
        throw new Error("No strategist report returned");
      }
      setReport(data.report);
      setSelectedEpisode((prev) =>
        prev ? { ...prev, strategistReport: data.report } : prev
      );
      toast.success("Episode analysis ready");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setStrategistLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Studio"
        description="Generate publish-ready assets from your episode transcript."
        action={<WaveformBars className="hidden md:flex" bars={8} />}
      />

      <Panel className="p-4 sm:p-5">
        <EpisodePicker
          episodes={episodes}
          value={episodeId}
          selected={selected}
          loading={episodeLoading}
          onChange={setEpisodeId}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <Panel className="p-3">
          <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Generators
          </p>
          <div className="flex flex-col gap-1">
            {generators.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setActive(g.id);
                }}
                className={cn(
                  "rounded-lg px-3 py-2 text-left text-sm transition",
                  active === g.id
                    ? "bg-illustration/12 text-foreground ring-1 ring-illustration/30"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </Panel>

        <Panel glow className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-foreground">
                {generators.find((g) => g.id === active)?.label}
              </h2>
              {isStrategist ? (
                <>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Scores, quotes, titles, sponsors, and next moves
                  </p>
                  {!hasTranscript ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Needs a processed episode with a transcript.
                    </p>
                  ) : report ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Cached for this episode — re-analyze anytime
                    </p>
                  ) : null}
                </>
              ) : isStored ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Loaded from processed episode data
                </p>
              ) : isClips ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Watch exported clips here, or open AI Clips to generate more
                </p>
              ) : isThumbnails ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Preview saved thumbnails here, or generate new ones in Thumbnail
                  Studio
                </p>
              ) : hasCachedMarketing ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Generated on upload — regenerate anytime
                </p>
              ) : null}
            </div>
            <Button
              onClick={generate}
              disabled={
                isStrategist
                  ? strategistLoading || !episodeId || !hasTranscript
                  : loading || episodeLoading || !episodeId
              }
              className="bg-foreground text-background hover:bg-foreground/90"
            >
              {isStrategist ? (
                strategistLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : report ? (
                  <RefreshCw className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )
              ) : loading || (isStored && episodeLoading) ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isClips ? (
                <Scissors className="size-4" />
              ) : isThumbnails ? (
                <ImageIcon className="size-4" />
              ) : isStored || hasCachedMarketing ? (
                <RefreshCw className="size-4" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {isStrategist
                ? report
                  ? "Re-analyze"
                  : "Analyze episode"
                : isClips
                  ? "Open AI Clips"
                  : isThumbnails
                    ? "Generate"
                    : isStored
                      ? "Refresh"
                      : hasCachedMarketing
                        ? "Regenerate"
                        : "Generate"}
            </Button>
          </div>
          <div className="mt-4 min-h-[280px] rounded-lg border border-border bg-muted/40 p-4">
            {isStrategist ? (
              strategistLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16">
                  <WaveformBars bars={12} />
                  <p className="text-sm text-muted-foreground">
                    Running analysis…
                  </p>
                </div>
              ) : report ? (
                <StrategistPanel report={report} />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                  <p className="text-sm text-muted-foreground">
                    {hasTranscript
                      ? "Run Analyze episode to get scores, quotes, and recommendations."
                      : "Upload and process an episode first to unlock analysis."}
                  </p>
                </div>
              )
            ) : loading || (isStored && episodeLoading) ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <WaveformBars bars={12} />
                <p className="text-sm text-muted-foreground">
                  {isStored ? "Loading episode…" : "Generating…"}
                </p>
              </div>
            ) : isStored ? (
              <StoredAssetPanel type={active} episode={selectedEpisode} />
            ) : isClips ? (
              <StudioClipsPanel
                clips={clips}
                loading={clipsLoading}
                episode={selectedEpisode}
                episodeId={episodeId}
                previewClip={previewClip}
                onPreview={setPreviewClip}
              />
            ) : isThumbnails ? (
              <StudioThumbnailsPanel
                images={thumbnailImages}
                loading={thumbnailsLoading}
                episodeId={episodeId}
              />
            ) : active === "titles" ? (
              <TitlesOutput content={output} />
            ) : (
              <MarkdownOutput content={output} />
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function EpisodePicker({
  episodes,
  value,
  selected,
  loading,
  onChange,
}: {
  episodes: Episode[];
  value: string;
  selected: Episode | null;
  loading: boolean;
  onChange: (id: string) => void;
}) {
  // #region agent log
  fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "0936d9",
    },
    body: JSON.stringify({
      sessionId: "0936d9",
      runId: "post-fix",
      hypothesisId: "A",
      location: "ai-studio/page.tsx:EpisodePicker",
      message: "EpisodePicker render",
      data: {
        episodeCount: episodes.length,
        value,
        hasSelected: Boolean(selected),
        wrappedInGroup: true,
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <div className="shrink-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Source episode
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground/80">
          Assets generate from this episode’s transcript
        </p>
      </div>

      <DropdownMenu
        onOpenChange={(open) => {
          // #region agent log
          fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Debug-Session-Id": "0936d9",
            },
            body: JSON.stringify({
              sessionId: "0936d9",
              runId: "post-fix",
              hypothesisId: "A",
              location: "ai-studio/page.tsx:EpisodePicker.onOpenChange",
              message: "Episode picker menu open change",
              data: { open, episodeCount: episodes.length },
              timestamp: Date.now(),
            }),
          }).catch(() => {});
          // #endregion
        }}
      >
        <DropdownMenuTrigger
          className={cn(
            "group flex w-full min-w-0 flex-1 items-center gap-3 rounded-xl border border-border/80 bg-background/80 px-3 py-2.5 text-left shadow-sm transition",
            "hover:border-illustration/35 hover:bg-illustration/5",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            "aria-expanded:border-illustration/40 aria-expanded:bg-illustration/5"
          )}
        >
          {selected ? (
            <EpisodeThumb
              gradient={selected.thumbnailGradient}
              mediaType={selected.mediaType}
              className="size-10"
            />
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-dashed border-border bg-muted/40" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-foreground">
              {selected?.title ?? "Select an episode"}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {selected ? (
                <>
                  <span className="capitalize">{selected.status}</span>
                  <span className="text-border">·</span>
                  <span className="capitalize">{selected.mediaType}</span>
                  <span className="text-border">·</span>
                  <span>{formatDuration(selected.durationSeconds)}</span>
                  {loading ? (
                    <>
                      <span className="text-border">·</span>
                      <span className="inline-flex items-center gap-1 text-illustration">
                        <Loader2 className="size-3 animate-spin" />
                        Loading
                      </span>
                    </>
                  ) : null}
                </>
              ) : (
                <span>Choose from your library</span>
              )}
            </div>
          </div>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-aria-expanded:rotate-180" />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-(--anchor-width) min-w-[min(100vw-2rem,22rem)] max-w-lg p-1.5"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] uppercase tracking-wide">
              {episodes.length} episode{episodes.length === 1 ? "" : "s"}
            </DropdownMenuLabel>
            {episodes.length === 0 ? (
              <div className="px-2.5 py-6 text-center text-sm text-muted-foreground">
                No episodes yet.{" "}
                <Link
                  href="/upload"
                  className="text-illustration underline-offset-2 hover:underline"
                >
                  Upload one
                </Link>
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                {episodes.map((ep) => {
                  const active = ep.id === value;
                  return (
                    <DropdownMenuItem
                      key={ep.id}
                      onClick={() => {
                        // #region agent log
                        fetch(
                          "http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8",
                          {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              "X-Debug-Session-Id": "0936d9",
                            },
                            body: JSON.stringify({
                              sessionId: "0936d9",
                              runId: "post-fix",
                              hypothesisId: "A",
                              location: "ai-studio/page.tsx:EpisodePicker.select",
                              message: "Episode selected without crash",
                              data: { episodeId: ep.id },
                              timestamp: Date.now(),
                            }),
                          }
                        ).catch(() => {});
                        // #endregion
                        onChange(ep.id);
                      }}
                      className={cn(
                        "cursor-pointer gap-3 rounded-lg px-2 py-2",
                        active && "bg-illustration/10 focus:bg-illustration/12"
                      )}
                    >
                      <EpisodeThumb
                        gradient={ep.thumbnailGradient}
                        mediaType={ep.mediaType}
                        className="size-9"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {ep.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs capitalize text-muted-foreground">
                          {ep.status}
                          <span className="mx-1 text-border">·</span>
                          {formatDuration(ep.durationSeconds)}
                        </p>
                      </div>
                      {active ? (
                        <Check className="size-4 shrink-0 text-illustration" />
                      ) : (
                        <span className="size-4 shrink-0" />
                      )}
                    </DropdownMenuItem>
                  );
                })}
              </div>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function parseTitleOptions(content: string): string[] {
  const lines = content
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^[\s>*-]*\d+[\).:\-]\s*/, "")
        .replace(/^[-*•]\s+/, "")
        .replace(/^#+\s*/, "")
        .replace(/^\*\*(.+)\*\*$/, "$1")
        .replace(/^["“]|["”]$/g, "")
        .trim()
    )
    .filter((line) => {
      if (line.length < 6) return false;
      if (/^(titles?|options?|here are|episode titles)/i.test(line)) return false;
      return true;
    });

  const unique: string[] = [];
  for (const line of lines) {
    if (!unique.some((u) => u.toLowerCase() === line.toLowerCase())) {
      unique.push(line);
    }
  }
  return unique;
}

function TitlesOutput({ content }: { content: string }) {
  const titles = parseTitleOptions(content);

  if (!content.trim()) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Title options will appear here.
      </p>
    );
  }

  if (titles.length === 0) {
    return <MarkdownOutput content={content} />;
  }

  return (
    <div className="space-y-2">
      <p className="mb-3 text-xs text-muted-foreground">
        {titles.length} title option{titles.length === 1 ? "" : "s"} — click copy to use one
      </p>
      <ul className="space-y-2">
        {titles.map((title, index) => (
          <li
            key={`${index}-${title.slice(0, 24)}`}
            className="group flex items-start gap-3 rounded-lg border border-border/80 bg-background/70 px-3 py-3 transition hover:border-illustration/30 hover:bg-illustration/5"
          >
            <span className="mt-0.5 w-6 shrink-0 text-center text-xs font-medium tabular-nums text-muted-foreground">
              {index + 1}
            </span>
            <p className="min-w-0 flex-1 font-display text-[15px] font-medium leading-snug text-foreground">
              {title}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 px-2 text-xs text-muted-foreground opacity-80 transition group-hover:opacity-100"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(title);
                  toast.success("Title copied");
                } catch {
                  toast.error("Couldn’t copy title");
                }
              }}
            >
              Copy
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MarkdownOutput({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Output will appear here.
      </p>
    );
  }

  return (
    <div
      className={cn(
        "max-w-none text-sm leading-relaxed text-foreground/85",
        "[&_h1]:mb-3 [&_h1]:font-display [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-foreground",
        "[&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground",
        "[&_h3]:mb-1.5 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-foreground",
        "[&_p]:mb-3 [&_p]:leading-relaxed",
        "[&_ul]:mb-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5",
        "[&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5",
        "[&_li]:leading-relaxed",
        "[&_strong]:font-semibold [&_strong]:text-foreground",
        "[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-illustration/40 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
        "[&_hr]:my-5 [&_hr]:border-border",
        "[&_a]:text-illustration [&_a]:underline [&_a]:underline-offset-2",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs"
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

function formatClipTs(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function StudioScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums text-foreground">{Math.round(pct)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-illustration to-[hsl(var(--brand-foreground-2))]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function StudioClipsPanel({
  clips,
  loading,
  episode,
  episodeId,
  previewClip,
  onPreview,
}: {
  clips: Clip[];
  loading: boolean;
  episode: Episode | null;
  episodeId: string;
  previewClip: Clip | null;
  onPreview: (clip: Clip | null) => void;
}) {
  // #region agent log
  fetch('http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'0936d9'},body:JSON.stringify({sessionId:'0936d9',runId:'pre-check',hypothesisId:'B',location:'ai-studio/page.tsx:StudioClipsPanel',message:'StudioClipsPanel render',data:{loading,clipCount:clips.length,episodeId,hasEpisode:Boolean(episode),hasMediaUrl:Boolean(episode?.mediaUrl),readyCount:clips.filter((c)=>c.exportStatus==='ready'&&c.exportedVideoUrl).length,previewId:previewClip?.id??null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-14">
        <WaveformBars bars={10} />
        <p className="text-sm text-muted-foreground">Loading clips…</p>
      </div>
    );
  }

  if (clips.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 border border-dashed border-border/80 py-14 text-center">
        <Scissors className="size-8 text-illustration/70" />
        <div>
          <p className="font-display text-base font-semibold text-foreground">
            No clips yet
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            Generate viral moments on the AI Clips page, then export to watch them
            here.
          </p>
        </div>
        <Button
          render={<Link href={`/clips?episode=${episodeId}`} />}
          className="bg-foreground text-background hover:bg-foreground/90"
        >
          <Scissors className="size-4" />
          Open AI Clips
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {clips.map((clip) => {
        const ready = clip.exportStatus === "ready" && Boolean(clip.exportedVideoUrl);
        const isPreview = previewClip?.id === clip.id;

        return (
          <div
            key={clip.id}
            className="flex flex-col rounded-xl border border-border/80 bg-background/80 p-4 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.35)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="min-w-0 flex-1 font-display text-base font-semibold leading-snug text-foreground">
                {clip.youtubeTitle || clip.title}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">{Math.round(clip.duration)}s</Badge>
                <Badge
                  variant={ready ? "secondary" : "outline"}
                  className={
                    ready
                      ? "bg-illustration/10 text-illustration"
                      : undefined
                  }
                >
                  {ready ? "Exported" : "Not exported"}
                </Badge>
              </div>
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <StudioScoreBar label="Virality" value={clip.viralityScore} />
              <StudioScoreBar label="Retention" value={clip.retentionScore} />
            </div>

            <p className="mt-3 text-xs tabular-nums text-muted-foreground">
              {formatClipTs(clip.startTime)} – {formatClipTs(clip.endTime)}
            </p>

            {clip.hook ? (
              <div className="mt-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Hook
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-foreground/85">
                  {clip.hook}
                </p>
              </div>
            ) : null}

            {clip.bestQuote ? (
              <blockquote className="mt-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-sm italic leading-relaxed text-foreground/85">
                “{clip.bestQuote}”
              </blockquote>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {clip.emotion ? (
                <Badge className="bg-illustration/10 capitalize text-illustration">
                  {clip.emotion}
                </Badge>
              ) : null}
              {clip.topic ? <Badge variant="outline">{clip.topic}</Badge> : null}
            </div>

            <div className="mt-4 flex-1">
              {ready ? (
                <div className="space-y-2">
                  <video
                    src={clip.exportedVideoUrl!}
                    controls
                    className="aspect-video w-full rounded-lg bg-black object-contain"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      render={
                        <a
                          href={clip.exportedVideoUrl!}
                          target="_blank"
                          rel="noreferrer"
                        />
                      }
                      className="bg-foreground text-background hover:bg-foreground/90"
                    >
                      <ExternalLink className="size-3.5" />
                      Open
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      render={
                        <a
                          href={clip.exportedVideoUrl!}
                          download={`${clip.id}.mp4`}
                        />
                      }
                    >
                      <Download className="size-3.5" />
                      Download
                    </Button>
                  </div>
                </div>
              ) : isPreview && episode?.mediaUrl ? (
                <StudioClipPreview
                  clip={clip}
                  mediaUrl={episode.mediaUrl}
                  onClose={() => onPreview(null)}
                />
              ) : (
                <div className="overflow-hidden rounded-lg border border-border/70">
                  <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-muted to-muted/40">
                    <Play className="size-8 text-muted-foreground/50" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 bg-muted/30 px-3 py-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!episode?.mediaUrl}
                      onClick={() => onPreview(clip)}
                    >
                      <Play className="size-3.5" />
                      Preview segment
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      {episode?.mediaUrl
                        ? "Or export on AI Clips for a standalone cut."
                        : "Export on AI Clips to watch the cut."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StudioThumbnailsPanel({
  images,
  loading,
  episodeId,
}: {
  images: ThumbnailImage[];
  loading: boolean;
  episodeId: string;
}) {
  const studioHref = `/thumbnails?episode=${encodeURIComponent(episodeId)}`;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-14">
        <WaveformBars bars={10} />
        <p className="text-sm text-muted-foreground">Loading thumbnails…</p>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 border border-dashed border-border/80 py-14 text-center">
        <ImageIcon className="size-8 text-illustration/70" />
        <div>
          <p className="font-display text-base font-semibold text-foreground">
            No thumbnails yet
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            Generate concepts and images in Thumbnail Studio, then they will show
            up here for this episode.
          </p>
        </div>
        <Button
          render={<Link href={studioHref} />}
          className="bg-foreground text-background hover:bg-foreground/90"
        >
          <ImageIcon className="size-4" />
          Open Thumbnail Studio
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {images.map((img) => (
          <div
            key={img.id}
            className="overflow-hidden rounded-xl border border-border/80 bg-background/80 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.35)]"
          >
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.imageUrl}
                alt="Generated thumbnail"
                className="aspect-video w-full object-cover"
              />
              {img.favorite ? (
                <Badge className="absolute right-2 top-2 bg-illustration/95 text-white">
                  <Heart className="size-3 fill-current" />
                  Favorite
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2 p-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = img.imageUrl;
                  a.download = `thumbnail-${img.id}.png`;
                  a.target = "_blank";
                  a.click();
                }}
              >
                <Download className="size-3.5" />
                Download
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center pt-1">
        <Button
          size="sm"
          variant="outline"
          render={<Link href={studioHref} />}
        >
          <ImageIcon className="size-3.5" />
          Open Thumbnail Studio
        </Button>
      </div>
    </div>
  );
}

function StudioClipPreview({
  clip,
  mediaUrl,
  onClose,
}: {
  clip: Clip;
  mediaUrl: string;
  onClose: () => void;
}) {
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoEl) return;
    const onReady = () => {
      videoEl.currentTime = clip.startTime;
      void videoEl.play().catch(() => undefined);
    };
    videoEl.addEventListener("loadedmetadata", onReady);
    if (videoEl.readyState >= 1) onReady();

    const onTime = () => {
      if (videoEl.currentTime >= clip.endTime) {
        videoEl.pause();
        videoEl.currentTime = clip.startTime;
      }
    };
    videoEl.addEventListener("timeupdate", onTime);
    return () => {
      videoEl.removeEventListener("loadedmetadata", onReady);
      videoEl.removeEventListener("timeupdate", onTime);
    };
  }, [videoEl, clip.startTime, clip.endTime]);

  return (
    <div className="space-y-2">
      <video
        ref={setVideoEl}
        src={mediaUrl}
        controls
        className="aspect-video w-full rounded-lg bg-black object-contain"
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-muted-foreground">
          Playing {formatClipTs(clip.startTime)} – {formatClipTs(clip.endTime)}
        </p>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close preview
        </Button>
      </div>
    </div>
  );
}

function StoredAssetPanel({
  type,
  episode,
}: {
  type: string;
  episode: Episode | null;
}) {
  if (!episode) {
    return (
      <EmptyStored message="Select an episode to view transcript and chapters." />
    );
  }

  if (type === "transcript") {
    return <TranscriptPanel episode={episode} />;
  }
  if (type === "chapters") {
    return <ChaptersPanel chapters={episode.chapters} />;
  }
  return (
    <TimestampsPanel
      chapters={episode.chapters}
      segments={episode.transcriptSegments}
    />
  );
}

function TranscriptPanel({ episode }: { episode: Episode }) {
  const segments = episode.transcriptSegments ?? [];
  const summary = episode.summary;

  if (!episode.transcript && segments.length === 0) {
    return (
      <EmptyStored message="No transcript yet. Upload and process this episode to generate one." />
    );
  }

  return (
    <div className="space-y-5">
      {summary ? <SummarySnippet summary={summary} /> : null}
      {episode.transcript ? (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Full transcript
          </p>
          <div className="max-h-[16rem] overflow-y-auto pr-1">
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/80">
              {episode.transcript}
            </p>
          </div>
        </div>
      ) : null}
      {segments.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Timed segments ({segments.length})
          </p>
          <div className="max-h-[14rem] overflow-y-auto pr-1">
            <ul className="space-y-1">
              {segments.map((seg, i) => (
                <li
                  key={`${seg.start}-${i}`}
                  className="flex gap-3 rounded-lg px-2 py-2 transition hover:bg-background/60"
                >
                  <span className="mt-0.5 w-12 shrink-0 font-mono text-[11px] tabular-nums text-illustration">
                    {formatTs(seg.start)}
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {seg.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ChaptersPanel({ chapters }: { chapters?: EpisodeChapter[] }) {
  if (!chapters || chapters.length === 0) {
    return (
      <EmptyStored message="No chapters yet. Upload and process this episode to generate chapters." />
    );
  }

  return (
    <ol className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
      {chapters.map((ch, i) => (
        <li
          key={`${ch.start}-${i}`}
          className="flex gap-4 rounded-lg border border-border/70 bg-background/50 p-4"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-illustration/12 font-mono text-xs font-semibold tabular-nums text-illustration">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] tabular-nums text-illustration">
              {formatTs(ch.start)}
              {ch.end > ch.start ? ` – ${formatTs(ch.end)}` : ""}
            </span>
            <p className="mt-1.5 text-sm font-medium text-foreground">{ch.title}</p>
            {ch.summary ? (
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {ch.summary}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function TimestampsPanel({
  chapters,
  segments,
}: {
  chapters?: EpisodeChapter[];
  segments?: TranscriptSegment[];
}) {
  if (chapters && chapters.length > 0) {
    return (
      <ul className="max-h-[28rem] space-y-2 overflow-y-auto font-mono text-sm tabular-nums">
        {chapters.map((ch, i) => (
          <li
            key={`${ch.start}-${i}`}
            className="flex gap-3 rounded-md px-2 py-1.5 text-foreground/85 hover:bg-background/60"
          >
            <span className="shrink-0 text-illustration">{formatTs(ch.start)}</span>
            <span className="font-sans text-muted-foreground">—</span>
            <span className="font-sans text-foreground/80">{ch.title}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (segments && segments.length > 0) {
    return (
      <ul className="max-h-[28rem] space-y-2 overflow-y-auto font-mono text-sm tabular-nums">
        {segments.map((seg, i) => (
          <li
            key={`${seg.start}-${i}`}
            className="flex gap-3 rounded-md px-2 py-1.5 text-foreground/85 hover:bg-background/60"
          >
            <span className="shrink-0 text-illustration">{formatTs(seg.start)}</span>
            <span className="font-sans text-muted-foreground">—</span>
            <span className="font-sans text-foreground/80">
              {seg.text.slice(0, 100)}
              {seg.text.length > 100 ? "…" : ""}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <EmptyStored message="No timestamps yet. Upload and process this episode to generate chapters or timed segments." />
  );
}

function SummarySnippet({ summary }: { summary: EpisodeSummary }) {
  return (
    <div className="rounded-lg border border-illustration/20 bg-illustration/5 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-illustration">
        AI summary
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{summary.tldr}</p>
      {summary.topics.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {summary.topics.map((t) => (
            <Badge key={t} variant="secondary" className="text-xs">
              {t}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function EmptyStored({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button
        render={<Link href="/upload" />}
        variant="outline"
        size="sm"
        className="border-illustration/30"
      >
        Go to Upload
      </Button>
    </div>
  );
}

function StrategistPanel({ report }: { report: StrategistReport }) {
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <Card title="Audience summary">
        <p className="text-sm text-muted-foreground">{report.audienceSummary}</p>
      </Card>
      <div className="grid grid-cols-2 gap-4">
        <Score label="Content score" value={report.contentScore} />
        <Score label="Virality score" value={report.viralityScore} />
      </div>
      <Card title="Top quotes">
        <ul className="space-y-2">
          {report.topQuotes.map((q) => (
            <li key={q} className="text-sm italic text-muted-foreground">
              “{q}”
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Suggested titles">
        <ul className="space-y-2">
          {report.suggestedTitles.map((t) => (
            <li key={t} className="text-sm text-muted-foreground">
              {t}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Best publishing time">
        <p className="text-sm text-muted-foreground">{report.bestPublishingTime}</p>
      </Card>
      <Card title="Platform recommendations">
        <ul className="space-y-2">
          {report.platformRecommendations.map((p) => (
            <li key={p.platform} className="flex items-start justify-between gap-2 text-sm">
              <span className="text-foreground/80">
                <strong className="text-foreground">{p.platform}</strong> — {p.reason}
              </span>
              <Badge variant="secondary" className="capitalize text-muted-foreground">
                {p.priority}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Content improvements">
        <ul className="space-y-2">
          {report.contentImprovements.map((i) => (
            <li key={i} className="text-sm text-muted-foreground">
              {i}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Potential sponsors">
        <ul className="space-y-2">
          {report.potentialSponsors.map((s) => (
            <li key={s.name} className="text-sm text-muted-foreground">
              <strong className="text-foreground">{s.name}</strong> — {s.fit}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Future episode ideas">
        <ul className="space-y-2">
          {report.futureEpisodeIdeas.map((i) => (
            <li key={i} className="text-sm text-muted-foreground">
              {i}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Trend analysis">
        <p className="text-sm text-muted-foreground">{report.trendAnalysis}</p>
      </Card>
      <Card title="Suggested thumbnails" className="md:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2">
          {report.suggestedThumbnails.map((t) => (
            <div key={t.title} className="rounded-lg border border-border bg-background/60 p-4">
              <p className="font-medium text-foreground">{t.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t.concept}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-border bg-background/70 p-4", className)}>
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-background/70 p-4 text-center">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-foreground">
        {value}
      </p>
      <div className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-illustration to-[hsl(var(--brand-foreground-2))]"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
