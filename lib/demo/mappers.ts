import type {
  AiAsset,
  Clip as PrismaClip,
  Episode as PrismaEpisode,
  StrategistReport as PrismaStrategistReport,
} from "@prisma/client";
import type {
  AiAssetType,
  Clip,
  Episode,
  EpisodeChapter,
  EpisodeSummary,
  StrategistReport,
  TranscriptSegment,
  YoutubePrivacyStatus,
  YoutubeUploadStatus,
} from "@/types";

export type PrismaEpisodeRow = PrismaEpisode & {
  aiAssets?: AiAsset[];
  strategistReports?: PrismaStrategistReport[];
};

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapEpisodeFromPrisma(row: PrismaEpisodeRow): Episode {
  const aiAssets: Partial<Record<AiAssetType, string>> = {};
  for (const asset of row.aiAssets ?? []) {
    aiAssets[asset.type as AiAssetType] = asset.content;
  }

  const latestReport = row.strategistReports?.[0];
  let strategistReport: StrategistReport | null = null;
  if (latestReport?.payload) {
    try {
      strategistReport = JSON.parse(latestReport.payload) as StrategistReport;
    } catch {
      strategistReport = null;
    }
  }

  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    description: row.description ?? undefined,
    status: row.status as Episode["status"],
    mediaType: row.mediaType as Episode["mediaType"],
    durationSeconds: row.durationSeconds,
    publishedAt: row.publishedAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
    thumbnailGradient: row.thumbnailGradient,
    downloads: row.downloads,
    fileName: row.fileName ?? undefined,
    mediaUrl: row.mediaUrl,
    summary: parseJson<EpisodeSummary | null>(row.summaryJson, null),
    transcript: row.transcript,
    transcriptSegments: parseJson<TranscriptSegment[]>(row.segmentsJson, []),
    chapters: parseJson<EpisodeChapter[]>(row.chaptersJson, []),
    aiAssets: Object.keys(aiAssets).length ? aiAssets : null,
    strategistReport,
    youtubeVideoId: row.youtubeVideoId,
    youtubeUrl: row.youtubeUrl,
    youtubePrivacy: (row.youtubePrivacy as YoutubePrivacyStatus | null) ?? null,
    youtubeUploadStatus: (row.youtubeUploadStatus as YoutubeUploadStatus) ?? "idle",
    youtubeUploadError: row.youtubeUploadError,
    youtubeUploadedAt: row.youtubeUploadedAt?.toISOString() ?? null,
  };
}

export function episodeScalarData(episode: Episode) {
  return {
    projectId: episode.projectId,
    title: episode.title,
    description: episode.description ?? null,
    status: episode.status,
    mediaType: episode.mediaType,
    durationSeconds: episode.durationSeconds,
    mediaUrl: episode.mediaUrl ?? null,
    thumbnailGradient: episode.thumbnailGradient,
    downloads: episode.downloads,
    fileName: episode.fileName ?? null,
    summaryJson: episode.summary ? JSON.stringify(episode.summary) : null,
    transcript: episode.transcript ?? null,
    chaptersJson: episode.chapters?.length
      ? JSON.stringify(episode.chapters)
      : null,
    segmentsJson: episode.transcriptSegments?.length
      ? JSON.stringify(episode.transcriptSegments)
      : null,
    publishedAt: episode.publishedAt ? new Date(episode.publishedAt) : null,
    youtubeVideoId: episode.youtubeVideoId ?? null,
    youtubeUrl: episode.youtubeUrl ?? null,
    youtubePrivacy: episode.youtubePrivacy ?? null,
    youtubeUploadStatus: episode.youtubeUploadStatus ?? "idle",
    youtubeUploadError: episode.youtubeUploadError ?? null,
    youtubeUploadedAt: episode.youtubeUploadedAt
      ? new Date(episode.youtubeUploadedAt)
      : null,
  };
}

export function mapClipFromPrisma(row: PrismaClip): Clip {
  return {
    id: row.id,
    episodeId: row.episodeId,
    title: row.title,
    startTime: row.startTime,
    endTime: row.endTime,
    duration: row.duration,
    viralityScore: row.viralityScore,
    retentionScore: row.retentionScore,
    hook: row.hook,
    reason: row.reason,
    emotion: row.emotion,
    topic: row.topic,
    hashtags: parseJson<string[]>(row.hashtags, []),
    youtubeTitle: row.youtubeTitle,
    description: row.description,
    bestQuote: row.bestQuote,
    exportedVideoUrl: row.exportedVideoUrl,
    exportStatus: row.exportStatus as Clip["exportStatus"],
    exportError: row.exportError,
    youtubeVideoId: row.youtubeVideoId,
    youtubeUrl: row.youtubeUrl,
    youtubePrivacy: (row.youtubePrivacy as YoutubePrivacyStatus | null) ?? null,
    youtubeUploadStatus: (row.youtubeUploadStatus as YoutubeUploadStatus) ?? "idle",
    youtubeUploadError: row.youtubeUploadError,
    youtubeUploadedAt: row.youtubeUploadedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function clipCreateData(clip: Clip) {
  return {
    id: clip.id,
    episodeId: clip.episodeId,
    title: clip.title,
    startTime: clip.startTime,
    endTime: clip.endTime,
    duration: clip.duration,
    viralityScore: clip.viralityScore,
    retentionScore: clip.retentionScore,
    hook: clip.hook,
    reason: clip.reason,
    emotion: clip.emotion,
    topic: clip.topic,
    hashtags: JSON.stringify(clip.hashtags ?? []),
    youtubeTitle: clip.youtubeTitle,
    description: clip.description,
    bestQuote: clip.bestQuote,
    exportedVideoUrl: clip.exportedVideoUrl,
    exportStatus: clip.exportStatus,
    exportError: clip.exportError ?? null,
    youtubeVideoId: clip.youtubeVideoId,
    youtubeUrl: clip.youtubeUrl,
    youtubePrivacy: clip.youtubePrivacy,
    youtubeUploadStatus: clip.youtubeUploadStatus,
    youtubeUploadError: clip.youtubeUploadError,
    youtubeUploadedAt: clip.youtubeUploadedAt
      ? new Date(clip.youtubeUploadedAt)
      : null,
    createdAt: new Date(clip.createdAt),
  };
}

export const episodeInclude = {
  aiAssets: true,
  strategistReports: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
};
