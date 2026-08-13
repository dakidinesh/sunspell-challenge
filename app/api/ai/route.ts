import { NextResponse } from "next/server";
import { getEpisode, updateEpisode } from "@/lib/demo/store";
import {
  generateAiAsset,
  generateStrategistReport,
} from "@/lib/ai/provider";
import type { AiAssetType, Episode, EpisodeChapter, TranscriptSegment } from "@/types";

const STORED_TYPES = new Set(["transcript", "chapters", "timestamps"]);

function formatTs(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function chaptersToContent(chapters: EpisodeChapter[]) {
  return chapters
    .map((ch) => `${formatTs(ch.start)} — ${ch.title}`)
    .join("\n");
}

function timestampsContent(
  chapters: EpisodeChapter[] | undefined,
  segments: TranscriptSegment[] | undefined
) {
  if (chapters && chapters.length > 0) {
    return chaptersToContent(chapters);
  }
  if (segments && segments.length > 0) {
    return segments
      .map((seg) => `${formatTs(seg.start)} — ${seg.text.slice(0, 80)}`)
      .join("\n");
  }
  return "";
}

function storedAssetResponse(type: string, episode: Episode) {
  const transcript = episode.transcript ?? "";
  const segments = episode.transcriptSegments ?? [];
  const chapters = episode.chapters ?? [];
  const summary = episode.summary ?? null;

  if (type === "transcript") {
    const content =
      transcript ||
      "No transcript yet. Upload and process this episode to generate one.";
    return NextResponse.json({
      content,
      source: "episode",
      transcript: transcript || null,
      segments,
      chapters,
      summary,
    });
  }

  if (type === "chapters") {
    const content =
      chapters.length > 0
        ? chaptersToContent(chapters)
        : "No chapters yet. Upload and process this episode to generate chapters.";
    return NextResponse.json({
      content,
      source: "episode",
      transcript: transcript || null,
      segments,
      chapters,
      summary,
    });
  }

  // timestamps
  const content =
    timestampsContent(chapters, segments) ||
    "No timestamps yet. Upload and process this episode to generate chapters or timed segments.";
  return NextResponse.json({
    content,
    source: "episode",
    transcript: transcript || null,
    segments,
    chapters,
    summary,
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { type, episodeId, title } = body as {
    type: string;
    episodeId?: string;
    title?: string;
  };

  if (type === "strategist") {
    if (!episodeId) {
      return NextResponse.json(
        { error: "Select an episode to analyze." },
        { status: 400 }
      );
    }
    const episode = await getEpisode(episodeId);
    if (!episode) {
      return NextResponse.json(
        { error: "Episode not found." },
        { status: 404 }
      );
    }
    const hasTranscript = Boolean(episode.transcript?.trim());
    const hasSummary = Boolean(episode.summary?.tldr?.trim());
    if (!hasTranscript && !hasSummary) {
      return NextResponse.json(
        {
          error:
            "This episode has no transcript yet. Upload and process it first.",
        },
        { status: 400 }
      );
    }

    const report = await generateStrategistReport({
      episodeId: episode.id,
      title: episode.title,
      transcript: episode.transcript,
      summary: episode.summary,
    });
    await updateEpisode(episodeId, { strategistReport: report });
    return NextResponse.json({ report });
  }

  const episode = episodeId ? await getEpisode(episodeId) : null;

  if (STORED_TYPES.has(type)) {
    if (!episode) {
      return NextResponse.json({
        content: "Select an episode to load transcript and chapters.",
        source: "episode",
        transcript: null,
        segments: [],
        chapters: [],
        summary: null,
      });
    }
    return storedAssetResponse(type, episode);
  }

  const content = await generateAiAsset({
    type,
    title: title || episode?.title || "Untitled episode",
    transcript: episode?.transcript,
  });

  if (episodeId && episode) {
    await updateEpisode(episodeId, {
      aiAssets: {
        ...(episode.aiAssets ?? {}),
        [type as AiAssetType]: content,
      },
    });
  }

  return NextResponse.json({ content });
}
