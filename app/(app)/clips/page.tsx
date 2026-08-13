"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Film,
  ImageIcon,
  Loader2,
  Play,
  Scissors,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import type { Clip, ClipExportStatus, Episode } from "@/types";
import { cn } from "@/lib/utils";
import { YoutubeUploadControls } from "@/components/app/youtube-upload-controls";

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

function exportStageLabel(status: ClipExportStatus) {
  switch (status) {
    case "queued":
      return "Loading FFmpeg in browser…";
    case "downloading":
      return "Downloading original video…";
    case "processing":
      return "Cutting clip in browser…";
    case "uploading":
      return "Uploading generated clip…";
    case "ready":
      return "Finalizing export…";
    case "failed":
      return "Export failed";
    default:
      return "";
  }
}

const exportingStatuses = new Set<ClipExportStatus>([
  "queued",
  "downloading",
  "processing",
  "uploading",
]);

export default function ClipsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
          Loading clips…
        </div>
      }
    >
      <ClipsInner />
    </Suspense>
  );
}

function ClipsInner() {
  const router = useRouter();
  const search = useSearchParams();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodeId, setEpisodeId] = useState("");
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loadingClips, setLoadingClips] = useState(false);
  const [previewClip, setPreviewClip] = useState<Clip | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/episodes")
      .then((r) => r.json())
      .then((d) => {
        const list: Episode[] = d.episodes ?? [];
        setEpisodes(list);
        const fromQuery = search.get("episode");
        setEpisodeId(fromQuery || list[0]?.id || "");
      });
  }, [search]);

  const loadEpisode = useCallback(async (id: string) => {
    if (!id) {
      setEpisode(null);
      return;
    }
    const res = await fetch(`/api/episodes?id=${encodeURIComponent(id)}`);
    const data = await res.json();
    setEpisode(data.episode ?? null);
  }, []);

  const loadClips = useCallback(async (id: string) => {
    if (!id) {
      setClips([]);
      return;
    }
    setLoadingClips(true);
    try {
      const res = await fetch(`/api/episodes/${encodeURIComponent(id)}/clips`);
      const data = await res.json();
      setClips(data.clips ?? []);
    } finally {
      setLoadingClips(false);
    }
  }, []);

  useEffect(() => {
    void loadEpisode(episodeId);
    void loadClips(episodeId);
  }, [episodeId, loadEpisode, loadClips]);

  // Poll exporting clips
  useEffect(() => {
    const active = clips.filter((c) => exportingStatuses.has(c.exportStatus));
    if (active.length === 0) return;
    const timer = setInterval(() => {
      void Promise.all(
        active.map(async (c) => {
          const res = await fetch(`/api/clips/${c.id}`);
          const data = await res.json();
          if (data.clip) {
            setClips((prev) =>
              prev.map((x) => (x.id === data.clip.id ? data.clip : x))
            );
          }
        })
      );
    }, 1500);
    return () => clearInterval(timer);
  }, [clips]);

  async function generate() {
    if (!episodeId) return;
    setGenerating(true);
    try {
      const res = await fetch(
        `/api/episodes/${encodeURIComponent(episodeId)}/generate-clips`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to generate clips");
        return;
      }
      setClips(data.clips ?? []);
      toast.success(`Found ${data.clips?.length ?? 0} viral moments`);
    } finally {
      setGenerating(false);
    }
  }

  async function exportClip(clip: Clip) {
    if (!selected?.mediaUrl) {
      toast.error("This episode has no media URL. Re-upload with R2 configured.");
      return;
    }

    setExportingId(clip.id);
    const setStage = (exportStatus: ClipExportStatus, exportError: string | null = null) => {
      setClips((prev) =>
        prev.map((c) =>
          c.id === clip.id ? { ...c, exportStatus, exportError } : c
        )
      );
    };

    setStage("queued");
    try {
      const { exportClipInBrowser } = await import("@/lib/client/ffmpeg-export");
      const { clip: updated } = await exportClipInBrowser({
        clipId: clip.id,
        mediaUrl: selected.mediaUrl,
        startTime: clip.startTime,
        endTime: clip.endTime,
        onStage: (stage) => setStage(stage),
      });
      if (updated && typeof updated === "object" && "id" in updated) {
        setClips((prev) =>
          prev.map((c) => (c.id === clip.id ? (updated as Clip) : c))
        );
      }
      toast.success("Clip exported", {
        action: {
          label: "View in Exports",
          onClick: () => router.push("/exports"),
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Export failed";
      setStage("failed", message);
      toast.error(message);
      if (/not found/i.test(message) || /Generate AI Clips again/i.test(message)) {
        void loadClips(episodeId);
      }
    } finally {
      setExportingId(null);
    }
  }

  async function copyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Could not copy");
    }
  }

  const selected = useMemo(
    () => episode ?? episodes.find((e) => e.id === episodeId) ?? null,
    [episode, episodes, episodeId]
  );

  const canPreview = Boolean(selected?.mediaUrl);

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Clips"
        description="Find viral moments from your timestamped transcript, then preview or export horizontal cuts."
        action={
          <div className="flex items-center gap-3">
            <WaveformBars className="hidden md:flex" bars={8} />
            <Button
              render={<Link href="/exports" />}
              variant="outline"
              className="border-illustration/30"
            >
              <Film className="size-4" />
              View Exports
            </Button>
          </div>
        }
      />

      <Panel className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <EpisodePicker
            episodes={episodes}
            value={episodeId}
            selected={selected}
            onChange={setEpisodeId}
          />
          <Button
            onClick={generate}
            disabled={!episodeId || generating}
            className="shrink-0 bg-foreground text-background hover:bg-foreground/90"
          >
            {generating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            Generate AI Clips
          </Button>
        </div>
      </Panel>

      {generating || loadingClips ? (
        <Panel className="flex flex-col items-center justify-center gap-3 py-16">
          <WaveformBars bars={14} />
          <p className="text-sm text-muted-foreground">
            {generating ? "Analyzing transcript for viral moments…" : "Loading clips…"}
          </p>
        </Panel>
      ) : clips.length === 0 ? (
        <Panel className="border-dashed p-10 text-center">
          <Scissors className="mx-auto size-8 text-illustration/70" />
          <p className="mt-3 font-display text-lg font-semibold text-foreground">
            No clip suggestions yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Select an episode with a transcript and click Generate AI Clips to
            surface the strongest moments.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {clips.map((clip) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              canPreview={canPreview}
              exporting={exportingId === clip.id || exportingStatuses.has(clip.exportStatus)}
              onPreview={() => setPreviewClip(clip)}
              onExport={() => void exportClip(clip)}
              onCopyTitle={() => void copyText("YouTube title", clip.youtubeTitle)}
              onCopyDescription={() =>
                void copyText("Description", clip.description)
              }
              onClipUpdate={(updated) =>
                setClips((prev) =>
                  prev.map((c) => (c.id === updated.id ? updated : c))
                )
              }
            />
          ))}
        </div>
      )}

      <PreviewDialog
        open={Boolean(previewClip)}
        onOpenChange={(open) => {
          if (!open) setPreviewClip(null);
        }}
        clip={previewClip}
        mediaUrl={
          previewClip?.exportedVideoUrl || selected?.mediaUrl || null
        }
        useExported={Boolean(previewClip?.exportedVideoUrl)}
      />
    </div>
  );
}

function EpisodePicker({
  episodes,
  value,
  selected,
  onChange,
}: {
  episodes: Episode[];
  value: string;
  selected: Episode | null;
  onChange: (id: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "group flex w-full min-w-0 flex-1 items-center gap-3 rounded-xl border border-border/80 bg-background/80 px-3 py-2.5 text-left shadow-sm transition",
          "hover:border-illustration/35 hover:bg-illustration/5",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        )}
      >
        {selected ? (
          <EpisodeThumb
            gradient={selected.thumbnailGradient}
            mediaType={selected.mediaType}
            className="size-10"
          />
        ) : (
          <div className="size-10 shrink-0 rounded-xl border border-dashed border-border bg-muted/40" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">
            {selected?.title ?? "Select an episode"}
          </p>
          <p className="mt-0.5 text-xs capitalize text-muted-foreground">
            {selected
              ? `${selected.status} · ${formatDuration(selected.durationSeconds)}`
              : "Choose from your library"}
          </p>
        </div>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-(--anchor-width) min-w-[min(100vw-2rem,22rem)] max-w-lg p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] uppercase tracking-wide">
            {episodes.length} episodes
          </DropdownMenuLabel>
          <div className="max-h-72 overflow-y-auto">
            {episodes.map((ep) => {
              const active = ep.id === value;
              return (
                <DropdownMenuItem
                  key={ep.id}
                  onClick={() => onChange(ep.id)}
                  className={cn(
                    "cursor-pointer gap-3 rounded-lg px-2 py-2",
                    active && "bg-illustration/10"
                  )}
                >
                  <EpisodeThumb
                    gradient={ep.thumbnailGradient}
                    mediaType={ep.mediaType}
                    className="size-9"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{ep.title}</p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {ep.status} · {formatDuration(ep.durationSeconds)}
                    </p>
                  </div>
                  {active ? <Check className="size-4 text-illustration" /> : null}
                </DropdownMenuItem>
              );
            })}
          </div>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums text-foreground">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-illustration to-[hsl(var(--brand-foreground-2))]"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function ClipCard({
  clip,
  canPreview,
  exporting,
  onPreview,
  onExport,
  onCopyTitle,
  onCopyDescription,
  onClipUpdate,
}: {
  clip: Clip;
  canPreview: boolean;
  exporting: boolean;
  onPreview: () => void;
  onExport: () => void;
  onCopyTitle: () => void;
  onCopyDescription: () => void;
  onClipUpdate: (clip: Clip) => void;
}) {
  const ready = clip.exportStatus === "ready" && clip.exportedVideoUrl;

  return (
    <Panel className="flex flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-display text-lg font-semibold leading-snug text-foreground">
          {clip.title}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">YouTube</Badge>
          <Badge variant="secondary">{Math.round(clip.duration)}s clip</Badge>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <ScoreBar label="Virality" value={clip.viralityScore} />
        <ScoreBar label="Retention" value={clip.retentionScore} />
      </div>

      <p className="mt-4 text-xs tabular-nums text-muted-foreground">
        {formatTs(clip.startTime)} – {formatTs(clip.endTime)} · {clip.duration}s
      </p>

      <div className="mt-4 space-y-3 text-sm">
        <Field label="Hook" value={clip.hook} />
        <Field label="Reason" value={clip.reason} />
        <div className="flex flex-wrap gap-2">
          <Badge className="bg-illustration/10 text-illustration capitalize">
            {clip.emotion}
          </Badge>
          <Badge variant="outline">{clip.topic}</Badge>
        </div>
        <blockquote className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-sm italic text-foreground/85">
          “{clip.bestQuote}”
        </blockquote>
        {clip.hashtags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {clip.hashtags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {tag.startsWith("#") ? tag : `#${tag}`}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {exporting && !ready ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-illustration/25 bg-illustration/5 px-3 py-2 text-sm text-illustration">
          <Loader2 className="size-3.5 animate-spin" />
          {exportStageLabel(clip.exportStatus)}
        </div>
      ) : null}

      {clip.exportStatus === "failed" && clip.exportError ? (
        <p className="mt-4 text-sm text-destructive">{clip.exportError}</p>
      ) : null}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Button
          variant="outline"
          size="sm"
          onClick={onPreview}
          disabled={!canPreview && !ready}
        >
          <Play className="size-3.5" />
          Preview
        </Button>
        {ready ? (
          <>
            <Button
              size="sm"
              render={<a href={clip.exportedVideoUrl!} target="_blank" rel="noreferrer" />}
              className="bg-foreground text-background hover:bg-foreground/90"
            >
              <ExternalLink className="size-3.5" />
              View Clip
            </Button>
            <Button
              size="sm"
              variant="outline"
              render={
                <a href={clip.exportedVideoUrl!} download={`${clip.id}.mp4`} />
              }
            >
              <Download className="size-3.5" />
              Download
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            onClick={onExport}
            disabled={exporting || !canPreview}
            className="bg-foreground text-background hover:bg-foreground/90"
          >
            {exporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Scissors className="size-3.5" />
            )}
            Export Clip
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onCopyTitle}>
          <Copy className="size-3.5" />
          Title
        </Button>
        <Button size="sm" variant="ghost" onClick={onCopyDescription}>
          <Copy className="size-3.5" />
          Description
        </Button>
        <Button
          size="sm"
          variant="outline"
          render={
            <Link href={`/thumbnails?clip=${encodeURIComponent(clip.id)}`} />
          }
        >
          <ImageIcon className="size-3.5" />
          Generate Thumbnail
        </Button>
      </div>

      {ready ? (
        <YoutubeUploadControls
          clip={clip}
          onClipUpdate={onClipUpdate}
          returnTo={`/clips?episode=${clip.episodeId}`}
        />
      ) : null}
    </Panel>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-foreground/85">{value}</p>
    </div>
  );
}

function PreviewDialog({
  open,
  onOpenChange,
  clip,
  mediaUrl,
  useExported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clip: Clip | null;
  mediaUrl: string | null;
  useExported: boolean;
}) {
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open || !videoEl || !clip) return;

    const video = videoEl;

    const seekAndPlay = () => {
      if (!useExported) {
        try {
          video.currentTime = clip.startTime;
        } catch {
          // ignore seek errors before metadata
        }
      }
      void video.play().catch(() => {});
    };

    const onTimeUpdate = () => {
      if (!useExported && video.currentTime >= clip.endTime) {
        video.pause();
        video.currentTime = clip.endTime;
      }
    };

    video.addEventListener("loadedmetadata", seekAndPlay);
    video.addEventListener("timeupdate", onTimeUpdate);
    if (video.readyState >= 1) seekAndPlay();

    return () => {
      video.removeEventListener("loadedmetadata", seekAndPlay);
      video.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [open, clip, useExported, mediaUrl, videoEl]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(96vw,72rem)] max-w-none gap-4 p-5 sm:max-w-none">
        <DialogHeader>
          <DialogTitle>{clip?.title ?? "Preview"}</DialogTitle>
          <DialogDescription>
            {clip
              ? useExported
                ? "Exported clip"
                : `${formatTs(clip.startTime)} – ${formatTs(clip.endTime)}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        {mediaUrl ? (
          <video
            key={`${clip?.id}-${mediaUrl}`}
            ref={setVideoEl}
            src={mediaUrl}
            controls
            className="aspect-video max-h-[min(78vh,48rem)] w-full rounded-xl bg-black object-contain"
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            No media URL available for preview.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
