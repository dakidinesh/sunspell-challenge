"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, ExternalLink, Film, ImageIcon, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { YoutubeUploadControls } from "@/components/app/youtube-upload-controls";
import type { Clip } from "@/types";

type ExportedClip = Clip & { episodeTitle?: string };

function formatTs(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function ExportsPage() {
  return (
    <Suspense
      fallback={
        <Panel className="animate-pulse p-10 text-center text-sm text-muted-foreground">
          Loading exports…
        </Panel>
      }
    >
      <ExportsInner />
    </Suspense>
  );
}

function ExportsInner() {
  const search = useSearchParams();
  const [clips, setClips] = useState<ExportedClip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/clips/exported")
      .then((r) => r.json())
      .then((d) => setClips(d.clips ?? []))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Exported clips"
        description="Watch and download cuts you’ve exported."
        action={
          <Button
            render={<Link href="/clips" />}
            variant="outline"
            className="border-illustration/30"
          >
            <Scissors className="size-4" />
            AI Clips
          </Button>
        }
      />

      {loading ? (
        <Panel className="animate-pulse p-10 text-center text-sm text-muted-foreground">
          Loading exports…
        </Panel>
      ) : clips.length === 0 ? (
        <Panel className="border-dashed p-10 text-center">
          <Film className="mx-auto size-8 text-illustration/70" />
          <p className="mt-3 font-display text-lg font-semibold text-foreground">
            No exported clips yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Generate viral moments on AI Clips, then click Export. Finished cuts
            show up here to watch and download.
          </p>
          <Button
            render={<Link href="/clips" />}
            className="mt-5 bg-foreground text-background hover:bg-foreground/90"
          >
            Go to AI Clips
          </Button>
        </Panel>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {clips.map((clip) => (
            <Panel key={clip.id} className="flex flex-col gap-4 p-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {clip.youtubeTitle || clip.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {clip.episodeTitle}
                  <span className="mx-1.5 text-border">·</span>
                  {formatTs(clip.startTime)} – {formatTs(clip.endTime)}
                  <span className="mx-1.5 text-border">·</span>
                  {Math.round(clip.duration)}s
                </p>
              </div>

              {clip.exportedVideoUrl ? (
                <video
                  src={clip.exportedVideoUrl}
                  controls
                  className="aspect-video w-full rounded-xl bg-black object-contain"
                />
              ) : null}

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
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link
                      href={`/thumbnails?clip=${encodeURIComponent(clip.id)}`}
                    />
                  }
                >
                  <ImageIcon className="size-3.5" />
                  Generate Thumbnail
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  render={
                    <Link href={`/clips?episode=${clip.episodeId}`} />
                  }
                >
                  Source episode
                </Button>
              </div>

              <YoutubeUploadControls
                clip={clip}
                returnTo="/exports"
                onClipUpdate={(updated) =>
                  setClips((prev) =>
                    prev.map((c) =>
                      c.id === updated.id
                        ? { ...c, ...updated, episodeTitle: c.episodeTitle }
                        : c
                    )
                  )
                }
              />
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
