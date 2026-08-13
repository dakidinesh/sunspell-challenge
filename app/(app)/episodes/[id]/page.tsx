"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, CircleDot, Clock, FileText, ImageIcon, ListOrdered, Mic2, Sparkles, Video, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/app/panel";
import { EpisodeYoutubeUploadControls } from "@/components/app/youtube-upload-controls";
import { easeOut } from "@/components/marketing/motion";
import type { Episode } from "@/types";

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
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min`;
}

/** Turn download-style filenames into a readable display title (no mid-phrase truncation). */
function displayEpisodeTitle(raw: string) {
  let t = raw.trim();
  t = t.replace(/\.(mp4|mov|webm|mkv|m4v|mp3|m4a|wav)$/i, "");
  t = t.replace(/^YTDown\.com[_-]?YouTube[_-]?/i, "");
  // e.g. _Media_1aA1WGON49E_001_1080p
  t = t.replace(/_Media_[A-Za-z0-9]+_\d+_\d+p$/i, "");
  t = t.replace(/[_]+/g, " ");
  t = t.replace(/\s+/g, " ").trim();
  // Keep hyphenated words readable without destroying meaning
  t = t.replace(/-/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return raw;
  return t;
}

export default function EpisodeDetailPage() {
  const params = useParams<{ id: string }>();
  const reduce = useReducedMotion();
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.id) return;
    setLoading(true);
    fetch(`/api/episodes?id=${params.id}`)
      .then((r) => r.json())
      .then((d) => setEpisode(d.episode ?? null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
        <div className="h-40 rounded-xl bg-muted" />
        <div className="h-48 rounded-xl bg-muted" />
        <div className="h-80 rounded-xl bg-muted" />
      </div>
    );
  }

  if (!episode) {
    return (
      <Panel className="mx-auto max-w-4xl border-dashed p-10 text-center">
        <p className="text-sm text-muted-foreground">Episode not found.</p>
        <Button
          render={<Link href="/episodes" />}
          className="mt-4 bg-foreground text-background hover:bg-foreground/90"
        >
          Back to episodes
        </Button>
      </Panel>
    );
  }

  const timedCount = episode.transcriptSegments?.length ?? 0;
  const chapterCount = episode.chapters?.length ?? 0;
  const title = displayEpisodeTitle(episode.title);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/episodes"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        Episodes
      </Link>

      <motion.header
        className="rounded-xl border border-border/80 bg-card p-5 shadow-[0_8px_30px_-18px_rgba(15,23,42,0.18)] sm:p-6"
        initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: easeOut }}
      >
        <div className="space-y-5">
          <div className="min-w-0">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Episode
            </p>
            <h1
              className="min-w-0 break-words [overflow-wrap:anywhere] font-display text-2xl font-semibold leading-snug tracking-tight text-foreground sm:text-3xl"
              title={episode.title}
            >
              {title}
            </h1>
            {title !== episode.title ? (
              <p className="mt-1.5 min-w-0 break-all text-xs leading-relaxed text-muted-foreground">
                {episode.title}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              <Badge
                variant="secondary"
                className="capitalize bg-illustration/10 text-illustration"
              >
                <CircleDot className="size-3" />
                {episode.status}
              </Badge>
              <Badge variant="outline" className="capitalize">
                {episode.mediaType === "video" ? (
                  <Video className="size-3" />
                ) : (
                  <Mic2 className="size-3" />
                )}
                {episode.mediaType}
              </Badge>
              <Badge variant="outline" className="tabular-nums">
                <Clock className="size-3" />
                {formatDuration(episode.durationSeconds)}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border/70 pt-4">
            <Button
              render={<Link href={`/clips?episode=${episode.id}`} />}
              className="bg-foreground text-background hover:bg-foreground/90"
            >
              Generate AI Clips
            </Button>
            <Button
              render={<Link href={`/thumbnails?episode=${episode.id}`} />}
              variant="outline"
            >
              <ImageIcon className="size-3.5" />
              Generate Thumbnail
            </Button>
            <Button
              render={<Link href={`/ai-studio?episode=${episode.id}&strategist=1`} />}
              variant="outline"
            >
              Analyze episode
            </Button>
            <Button
              render={<Link href={`/ai-studio?episode=${episode.id}`} />}
              variant="outline"
            >
              AI Studio
            </Button>
          </div>
        </div>
      </motion.header>

      <Panel className="overflow-hidden p-4 sm:p-5">
        {episode.mediaUrl ? (
          episode.mediaType === "video" ? (
            <video
              key={episode.mediaUrl}
              controls
              playsInline
              preload="metadata"
              src={episode.mediaUrl}
              className="aspect-video w-full rounded-lg bg-black object-contain"
            >
              Your browser does not support video playback.
            </video>
          ) : (
            <div className="rounded-lg border border-border/70 bg-muted/40 px-4 py-6">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Audio
              </p>
              <audio
                key={episode.mediaUrl}
                controls
                preload="metadata"
                src={episode.mediaUrl}
                className="w-full"
              >
                Your browser does not support audio playback.
              </audio>
            </div>
          )
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No playable file on this episode. Upload media with R2 configured, or re-upload
              to attach a video/audio URL.
            </p>
          </div>
        )}

        {episode.mediaUrl ? (
          <EpisodeYoutubeUploadControls
            episode={episode}
            returnTo={`/episodes/${episode.id}`}
            onEpisodeUpdate={setEpisode}
            className="mt-4"
          />
        ) : null}
      </Panel>

      {episode.summary ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: easeOut }}
        >
          <Panel glow className="p-6 sm:p-7">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-illustration/12 text-illustration">
                <Sparkles className="size-4" />
              </span>
              <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                AI summary
              </h2>
            </div>
            <p className="text-base leading-relaxed text-foreground/90">{episode.summary.tldr}</p>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="font-medium text-foreground">Key points</h3>
                <ul className="mt-3 space-y-2.5">
                  {episode.summary.keyPoints.map((p, i) => (
                    <motion.li
                      key={p}
                      className="flex gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground"
                      initial={reduce ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.06, ease: easeOut }}
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-illustration" />
                      {p}
                    </motion.li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-medium text-foreground">Topics</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {episode.summary.topics.map((t, i) => (
                    <motion.div
                      key={t}
                      initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.05, ease: easeOut }}
                    >
                      <Badge className="border border-illustration/20 bg-illustration/10 px-2.5 py-1 text-illustration">
                        {t}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </Panel>
        </motion.div>
      ) : (
        <Panel className="border-dashed p-8 text-center text-sm text-muted-foreground">
          No summary yet. Upload media to auto-transcribe and summarize.
        </Panel>
      )}

      {/* 1. Full transcript */}
      <ContentSection
        icon={FileText}
        title="Full transcript"
        delay={0.16}
        reduce={reduce}
      >
        {episode.transcript ? (
          <div className="max-h-[28rem] overflow-y-auto pr-1 [mask-image:linear-gradient(to_bottom,black_85%,transparent)]">
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/75">
              {episode.transcript}
            </p>
          </div>
        ) : (
          <EmptyState message="Transcript will appear after processing." />
        )}
      </ContentSection>

      {/* 2. Timed */}
      <ContentSection
        icon={Clock}
        title="Timed"
        count={timedCount || undefined}
        delay={0.22}
        reduce={reduce}
      >
        {episode.transcriptSegments && episode.transcriptSegments.length > 0 ? (
          <div className="relative max-h-[28rem] overflow-y-auto pr-1 [mask-image:linear-gradient(to_bottom,black_90%,transparent)]">
            <ul className="space-y-1">
              {episode.transcriptSegments.map((seg, i) => (
                <li
                  key={`${seg.start}-${i}`}
                  className="group flex gap-3 rounded-lg border border-transparent px-3 py-2.5 transition hover:border-border hover:bg-muted/50"
                >
                  <span className="sticky top-2 mt-0.5 w-12 shrink-0 border-l-2 border-illustration/50 pl-2 font-mono text-[11px] tabular-nums text-illustration">
                    {formatTs(seg.start)}
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground group-hover:text-foreground/85">
                    {seg.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState message="Timed transcript appears after processing. Re-upload if this episode has no segments yet." />
        )}
      </ContentSection>

      {/* 3. Chapters */}
      <ContentSection
        icon={ListOrdered}
        title="Chapters"
        count={chapterCount || undefined}
        delay={0.28}
        reduce={reduce}
      >
        {episode.chapters && episode.chapters.length > 0 ? (
          <ol className="space-y-3">
            {episode.chapters.map((ch, i) => (
              <li
                key={`${ch.start}-${i}`}
                className="flex gap-4 rounded-lg border border-border/70 bg-muted/30 p-4 transition hover:border-illustration/30 hover:bg-illustration/5"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-illustration/12 font-mono text-xs font-semibold tabular-nums text-illustration">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="rounded-md bg-background px-2 py-0.5 font-mono text-[11px] tabular-nums text-illustration">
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
        ) : (
          <EmptyState message="Chapters appear after processing. Re-upload to generate chapters for this episode." />
        )}
      </ContentSection>
    </div>
  );
}

function ContentSection({
  icon: Icon,
  title,
  count,
  children,
  delay,
  reduce,
}: {
  icon: LucideIcon;
  title: string;
  count?: number;
  children: React.ReactNode;
  delay: number;
  reduce: boolean | null;
}) {
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: easeOut }}
    >
      <Panel className="overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border/70 bg-muted/30 px-5 py-3.5 sm:px-6">
          <span className="flex size-8 items-center justify-center rounded-lg bg-illustration/12 text-illustration">
            <Icon className="size-4" />
          </span>
          <h2 className="font-display font-semibold text-foreground">{title}</h2>
          {count != null ? (
            <Badge variant="secondary" className="ml-auto tabular-nums">
              {count}
            </Badge>
          ) : null}
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </Panel>
    </motion.div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
