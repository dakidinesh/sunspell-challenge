"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type {
  Clip,
  Episode,
  YoutubePrivacyStatus,
  YoutubeUploadStatus,
} from "@/types";
import { cn } from "@/lib/utils";

function YoutubeGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.8 15.5v-7l6.3 3.5-6.3 3.5z" />
    </svg>
  );
}

const PENDING_KEY = "podcastos_youtube_pending_upload";

type PendingUpload =
  | { kind: "clip"; id: string; privacyStatus: YoutubePrivacyStatus }
  | { kind: "episode"; id: string; privacyStatus: YoutubePrivacyStatus }
  | { clipId: string; privacyStatus: YoutubePrivacyStatus }; // legacy

function youtubeStageLabel(
  status: YoutubeUploadStatus | "connecting_local" | undefined,
  noun: string
) {
  switch (status) {
    case "connecting":
    case "connecting_local":
      return "Connecting Google…";
    case "downloading":
      return `Downloading ${noun}…`;
    case "uploading":
      return "Uploading to YouTube…";
    case "finalizing":
      return "Finalizing…";
    default:
      return "Uploading…";
  }
}

function YoutubeSuccessBlock({
  youtubeUrl,
  youtubeVideoId,
  className,
}: {
  youtubeUrl: string;
  youtubeVideoId?: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-3 rounded-xl border border-illustration/25 bg-illustration/5 p-3",
        className
      )}
    >
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <YoutubeGlyph className="size-4 text-illustration" />
        Uploaded Successfully
      </div>
      <p className="mt-1 truncate text-xs text-muted-foreground">{youtubeUrl}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          render={<a href={youtubeUrl} target="_blank" rel="noreferrer" />}
          className="bg-foreground text-background hover:bg-foreground/90"
        >
          <ExternalLink className="size-3.5" />
          Open on YouTube
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(youtubeUrl);
              toast.success("Link copied");
            } catch {
              toast.error("Could not copy");
            }
          }}
        >
          <Copy className="size-3.5" />
          Copy Link
        </Button>
        {youtubeVideoId ? (
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={`/audience-insights?video=${encodeURIComponent(youtubeVideoId)}`}
              />
            }
          >
            <Users className="size-3.5" />
            Audience Insights
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function YoutubeUploadForm({
  id,
  privacy,
  setPrivacy,
  uploading,
  stage,
  noun,
  error,
  onUpload,
  className,
}: {
  id: string;
  privacy: YoutubePrivacyStatus;
  setPrivacy: (v: YoutubePrivacyStatus) => void;
  uploading: boolean;
  stage: YoutubeUploadStatus | "connecting_local" | undefined;
  noun: string;
  error?: string | null;
  onUpload: () => void;
  className?: string;
}) {
  return (
    <div className={cn("mt-3 space-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-muted-foreground" htmlFor={`yt-privacy-${id}`}>
          Privacy
        </label>
        <select
          id={`yt-privacy-${id}`}
          value={privacy}
          disabled={uploading}
          onChange={(e) => setPrivacy(e.target.value as YoutubePrivacyStatus)}
          className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
        >
          <option value="private">Private</option>
          <option value="unlisted">Unlisted</option>
          <option value="public">Public</option>
        </select>
        <Button
          size="sm"
          variant="outline"
          disabled={uploading}
          onClick={onUpload}
          className="border-illustration/30"
        >
          {uploading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <YoutubeGlyph className="size-3.5" />
          )}
          Upload to YouTube
        </Button>
      </div>
      {uploading ? (
        <p className="flex items-center gap-2 text-xs text-illustration">
          <Loader2 className="size-3 animate-spin" />
          {youtubeStageLabel(stage, noun)}
        </p>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function parsePending(raw: string): PendingUpload | null {
  try {
    return JSON.parse(raw) as PendingUpload;
  } catch {
    return null;
  }
}

function pendingMatchesClip(pending: PendingUpload, clipId: string) {
  if ("kind" in pending && pending.kind === "clip") return pending.id === clipId;
  if ("clipId" in pending) return pending.clipId === clipId;
  return false;
}

function pendingMatchesEpisode(pending: PendingUpload, episodeId: string) {
  return "kind" in pending && pending.kind === "episode" && pending.id === episodeId;
}

function pendingPrivacy(pending: PendingUpload) {
  return pending.privacyStatus;
}

export function YoutubeUploadControls({
  clip,
  onClipUpdate,
  returnTo,
  className,
}: {
  clip: Clip;
  onClipUpdate: (clip: Clip) => void;
  returnTo: string;
  className?: string;
}) {
  const [privacy, setPrivacy] = useState<YoutubePrivacyStatus>(
    clip.youtubePrivacy || "private"
  );
  const [busy, setBusy] = useState(false);
  const [localStage, setLocalStage] = useState<
    YoutubeUploadStatus | "connecting_local" | null
  >(null);

  const runUpload = useCallback(
    async (clipId: string, privacyStatus: YoutubePrivacyStatus) => {
      setBusy(true);
      setLocalStage("connecting");
      try {
        const statusRes = await fetch("/api/youtube/status");
        const statusData = await statusRes.json();
        if (!statusData.connected) {
          sessionStorage.setItem(
            PENDING_KEY,
            JSON.stringify({
              kind: "clip",
              id: clipId,
              privacyStatus,
            } satisfies PendingUpload)
          );
          setLocalStage("connecting_local");
          window.location.href = `/api/youtube/auth?returnTo=${encodeURIComponent(returnTo)}`;
          return;
        }

        setLocalStage("downloading");
        const res = await fetch("/api/youtube/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clipId, privacyStatus }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.code === "YOUTUBE_NOT_CONNECTED") {
            sessionStorage.setItem(
              PENDING_KEY,
              JSON.stringify({
                kind: "clip",
                id: clipId,
                privacyStatus,
              } satisfies PendingUpload)
            );
            window.location.href = `/api/youtube/auth?returnTo=${encodeURIComponent(returnTo)}`;
            return;
          }
          throw new Error(data.error || "YouTube upload failed");
        }
        if (data.clip) onClipUpdate(data.clip as Clip);
        toast.success("Uploaded to YouTube");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "YouTube upload failed";
        toast.error(message);
        onClipUpdate({
          ...clip,
          youtubeUploadStatus: "failed",
          youtubeUploadError: message,
        });
      } finally {
        setBusy(false);
        setLocalStage(null);
      }
    },
    [clip, onClipUpdate, returnTo]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const yt = params.get("youtube");
    if (yt === "error") {
      toast.error(params.get("message") || "Google authorization failed");
      params.delete("youtube");
      params.delete("message");
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${params.toString() ? `?${params}` : ""}`
      );
      return;
    }
    if (yt !== "connected") return;

    params.delete("youtube");
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${params.toString() ? `?${params}` : ""}`
    );

    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    const pending = parsePending(raw);
    if (!pending || !pendingMatchesClip(pending, clip.id)) return;
    sessionStorage.removeItem(PENDING_KEY);
    void runUpload(clip.id, pendingPrivacy(pending));
  }, [clip.id, runUpload]);

  const uploading =
    busy ||
    ["connecting", "downloading", "uploading", "finalizing"].includes(
      clip.youtubeUploadStatus
    );
  const stage = localStage || clip.youtubeUploadStatus;
  const uploaded = clip.youtubeUploadStatus === "ready" && clip.youtubeUrl;

  if (uploaded) {
    return (
      <YoutubeSuccessBlock
        youtubeUrl={clip.youtubeUrl!}
        youtubeVideoId={clip.youtubeVideoId}
        className={className}
      />
    );
  }

  return (
    <YoutubeUploadForm
      id={clip.id}
      privacy={privacy}
      setPrivacy={setPrivacy}
      uploading={uploading}
      stage={stage}
      noun="clip"
      error={
        clip.youtubeUploadStatus === "failed" ? clip.youtubeUploadError : null
      }
      onUpload={() => void runUpload(clip.id, privacy)}
      className={className}
    />
  );
}

export function EpisodeYoutubeUploadControls({
  episode,
  onEpisodeUpdate,
  returnTo,
  className,
}: {
  episode: Episode;
  onEpisodeUpdate: (episode: Episode) => void;
  returnTo: string;
  className?: string;
}) {
  const [privacy, setPrivacy] = useState<YoutubePrivacyStatus>(
    episode.youtubePrivacy || "private"
  );
  const [busy, setBusy] = useState(false);
  const [localStage, setLocalStage] = useState<
    YoutubeUploadStatus | "connecting_local" | null
  >(null);

  const runUpload = useCallback(
    async (episodeId: string, privacyStatus: YoutubePrivacyStatus) => {
      setBusy(true);
      setLocalStage("connecting");
      try {
        const statusRes = await fetch("/api/youtube/status");
        const statusData = await statusRes.json();
        if (!statusData.connected) {
          sessionStorage.setItem(
            PENDING_KEY,
            JSON.stringify({
              kind: "episode",
              id: episodeId,
              privacyStatus,
            } satisfies PendingUpload)
          );
          setLocalStage("connecting_local");
          window.location.href = `/api/youtube/auth?returnTo=${encodeURIComponent(returnTo)}`;
          return;
        }

        setLocalStage("downloading");
        const res = await fetch("/api/youtube/upload-episode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ episodeId, privacyStatus }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.code === "YOUTUBE_NOT_CONNECTED") {
            sessionStorage.setItem(
              PENDING_KEY,
              JSON.stringify({
                kind: "episode",
                id: episodeId,
                privacyStatus,
              } satisfies PendingUpload)
            );
            window.location.href = `/api/youtube/auth?returnTo=${encodeURIComponent(returnTo)}`;
            return;
          }
          throw new Error(data.error || "YouTube upload failed");
        }
        if (data.episode) onEpisodeUpdate(data.episode as Episode);
        toast.success("Episode uploaded to YouTube");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "YouTube upload failed";
        toast.error(message);
        onEpisodeUpdate({
          ...episode,
          youtubeUploadStatus: "failed",
          youtubeUploadError: message,
        });
      } finally {
        setBusy(false);
        setLocalStage(null);
      }
    },
    [episode, onEpisodeUpdate, returnTo]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const yt = params.get("youtube");
    if (yt === "error") {
      toast.error(params.get("message") || "Google authorization failed");
      params.delete("youtube");
      params.delete("message");
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${params.toString() ? `?${params}` : ""}`
      );
      return;
    }
    if (yt !== "connected") return;

    params.delete("youtube");
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${params.toString() ? `?${params}` : ""}`
    );

    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    const pending = parsePending(raw);
    if (!pending || !pendingMatchesEpisode(pending, episode.id)) return;
    sessionStorage.removeItem(PENDING_KEY);
    void runUpload(episode.id, pendingPrivacy(pending));
  }, [episode.id, runUpload]);

  const status = episode.youtubeUploadStatus ?? "idle";
  const uploading =
    busy ||
    ["connecting", "downloading", "uploading", "finalizing"].includes(status);
  const stage = localStage || status;
  const uploaded = status === "ready" && Boolean(episode.youtubeUrl);

  if (!episode.mediaUrl) {
    return (
      <p className={cn("mt-3 text-xs text-muted-foreground", className)}>
        Add a video file to this episode before uploading to YouTube.
      </p>
    );
  }

  if (episode.mediaType === "audio") {
    return (
      <p className={cn("mt-3 text-xs text-muted-foreground", className)}>
        YouTube upload requires video. This episode is audio-only.
      </p>
    );
  }

  if (uploaded && episode.youtubeUrl) {
    return (
      <YoutubeSuccessBlock
        youtubeUrl={episode.youtubeUrl}
        youtubeVideoId={episode.youtubeVideoId}
        className={className}
      />
    );
  }

  return (
    <YoutubeUploadForm
      id={episode.id}
      privacy={privacy}
      setPrivacy={setPrivacy}
      uploading={uploading}
      stage={stage}
      noun="episode"
      error={status === "failed" ? episode.youtubeUploadError : null}
      onUpload={() => void runUpload(episode.id, privacy)}
      className={className}
    />
  );
}
