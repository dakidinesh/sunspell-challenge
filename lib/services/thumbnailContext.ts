import { getClip, getEpisode } from "@/lib/demo/store";
import type { Clip, Episode, ThumbnailSourceType } from "@/types";

export type ThumbnailContext = {
  sourceType: ThumbnailSourceType;
  episodeId: string | null;
  clipId: string | null;
  topicLabel: string;
  title: string;
  hook?: string;
  reason?: string;
  topic?: string;
  bestQuote?: string;
  emotion?: string;
  viralityScore?: number;
  youtubeTitle?: string;
  summaryTldr?: string;
  audienceSummary?: string;
  transcriptExcerpt: string;
  youtubeVideoId: string | null;
};

function sliceTranscriptAround(
  episode: Episode,
  start: number,
  end: number,
  pad = 30
): string {
  const segments = episode.transcriptSegments ?? [];
  if (segments.length) {
    const from = Math.max(0, start - pad);
    const to = end + pad;
    const slice = segments
      .filter((s) => s.end >= from && s.start <= to)
      .map((s) => s.text)
      .join(" ");
    if (slice.trim()) return slice.slice(0, 4000);
  }
  return (episode.transcript ?? "").slice(0, 6000);
}

export async function buildThumbnailContext(input: {
  sourceType: ThumbnailSourceType;
  episodeId?: string;
  clipId?: string;
}): Promise<ThumbnailContext> {
  if (input.sourceType === "clip") {
    if (!input.clipId) throw Object.assign(new Error("clipId required"), { status: 400 });
    const clip = await getClip(input.clipId);
    if (!clip) throw Object.assign(new Error("Clip not found."), { status: 404 });
    const episode = await getEpisode(clip.episodeId);
    if (!episode) throw Object.assign(new Error("Episode not found."), { status: 404 });

    return {
      sourceType: "clip",
      episodeId: episode.id,
      clipId: clip.id,
      topicLabel: episode.title,
      title: clip.youtubeTitle || clip.title,
      hook: clip.hook,
      reason: clip.reason,
      topic: clip.topic,
      bestQuote: clip.bestQuote,
      emotion: clip.emotion,
      viralityScore: clip.viralityScore,
      youtubeTitle: clip.youtubeTitle,
      transcriptExcerpt: sliceTranscriptAround(episode, clip.startTime, clip.endTime),
      youtubeVideoId: clip.youtubeVideoId,
    };
  }

  if (!input.episodeId) {
    throw Object.assign(new Error("episodeId required"), { status: 400 });
  }
  const episode = await getEpisode(input.episodeId);
  if (!episode) throw Object.assign(new Error("Episode not found."), { status: 404 });

  let audienceSummary: string | undefined;
  if (episode.strategistReport?.audienceSummary) {
    audienceSummary = episode.strategistReport.audienceSummary;
  }

  return {
    sourceType: "episode",
    episodeId: episode.id,
    clipId: null,
    topicLabel: episode.title,
    title: episode.title,
    summaryTldr: episode.summary?.tldr,
    topic: episode.summary?.topics?.join(", "),
    audienceSummary,
    transcriptExcerpt: (episode.transcript ?? "").slice(0, 8000),
    youtubeVideoId: episode.youtubeVideoId ?? null,
  };
}

export function assertClipReadyForThumbnails(clip: Clip) {
  // Concepts allowed for any clip; images recommended after export but not required
  return clip;
}
