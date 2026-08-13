import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import {
  clipCreateData,
  episodeInclude,
  episodeScalarData,
  mapClipFromPrisma,
  mapEpisodeFromPrisma,
} from "@/lib/demo/mappers";
import {
  DEFAULT_PROJECT_ID,
  ensureDefaultWorkspace,
} from "@/lib/demo/workspace";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type {
  Clip,
  ClipExportStatus,
  Episode,
  EpisodeSummary,
  TranscriptSegment,
} from "@/types";
import { demoEpisodes } from "@/lib/demo/data";

const g = globalThis as unknown as {
  __podcastosStore?: {
    episodes: Episode[];
    clips: Clip[];
  };
};

const DATA_DIR = path.join(process.cwd(), ".data");
const CLIPS_FILE = path.join(DATA_DIR, "clips.json");
const EPISODES_FILE = path.join(DATA_DIR, "episodes.json");

function loadPersistedEpisodes(): Episode[] | null {
  try {
    if (!existsSync(EPISODES_FILE)) return null;
    const raw = readFileSync(EPISODES_FILE, "utf8");
    const parsed = JSON.parse(raw) as Episode[];
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistEpisodes(episodes: Episode[]) {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(EPISODES_FILE, JSON.stringify(episodes, null, 2), "utf8");
  } catch {
    // best-effort
  }
}

function loadPersistedClips(): Clip[] {
  try {
    if (!existsSync(CLIPS_FILE)) return [];
    const raw = readFileSync(CLIPS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Clip[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map(migrateClipScores);
  } catch {
    return [];
  }
}

function migrateClipScores(clip: Clip): Clip {
  const scale = (n: number) =>
    typeof n === "number" && n > 0 && n <= 10 ? Math.round(n * 10) : n;
  return {
    ...clip,
    viralityScore: scale(clip.viralityScore),
    retentionScore: scale(clip.retentionScore),
    youtubeVideoId: clip.youtubeVideoId ?? null,
    youtubeUrl: clip.youtubeUrl ?? null,
    youtubePrivacy: clip.youtubePrivacy ?? null,
    youtubeUploadStatus: clip.youtubeUploadStatus ?? "idle",
    youtubeUploadError: clip.youtubeUploadError ?? null,
    youtubeUploadedAt: clip.youtubeUploadedAt ?? null,
  };
}

function persistClips(clips: Clip[]) {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(CLIPS_FILE, JSON.stringify(clips, null, 2), "utf8");
  } catch {
    // best-effort
  }
}

function fileStore() {
  if (!g.__podcastosStore) {
    const persisted = loadPersistedEpisodes();
    g.__podcastosStore = {
      episodes: persisted ?? structuredClone(demoEpisodes),
      clips: loadPersistedClips(),
    };
    if (!persisted) {
      persistEpisodes(g.__podcastosStore.episodes);
    }
  } else if (!existsSync(EPISODES_FILE)) {
    persistEpisodes(g.__podcastosStore.episodes);
  }
  if (!g.__podcastosStore.clips) {
    g.__podcastosStore.clips = loadPersistedClips();
  }
  const before = g.__podcastosStore.clips;
  const migrated = before.map(migrateClipScores);
  const changed = migrated.some((c, i) => {
    const b = before[i];
    return (
      c.viralityScore !== b.viralityScore ||
      c.retentionScore !== b.retentionScore ||
      c.youtubeUploadStatus !== b.youtubeUploadStatus ||
      c.youtubeVideoId !== b.youtubeVideoId
    );
  });
  if (changed) {
    g.__podcastosStore.clips = migrated;
    persistClips(migrated);
  }
  return g.__podcastosStore;
}

async function syncEpisodeRelations(
  episodeId: string,
  episode: Episode
) {
  const prisma = getPrisma();
  if (!prisma) return;

  if (episode.aiAssets && typeof episode.aiAssets === "object") {
    await prisma.aiAsset.deleteMany({ where: { episodeId } });
    const entries = Object.entries(episode.aiAssets).filter(
      ([, content]) => Boolean(content)
    );
    if (entries.length) {
      await prisma.aiAsset.createMany({
        data: entries.map(([type, content]) => ({
          episodeId,
          type,
          content: content as string,
        })),
      });
    }
  }

  if (episode.strategistReport) {
    await prisma.strategistReport.deleteMany({ where: { episodeId } });
    await prisma.strategistReport.create({
      data: {
        episodeId,
        payload: JSON.stringify(episode.strategistReport),
      },
    });
  }
}

async function fetchEpisode(id: string): Promise<Episode | null> {
  const prisma = getPrisma();
  if (!prisma) {
    if (isDatabaseConfigured()) {
      // Prisma client is stale/unavailable — avoid silent .data fallback
      return null;
    }
    return fileStore().episodes.find((e) => e.id === id) ?? null;
  }
  const row = await prisma.episode.findUnique({
    where: { id },
    include: episodeInclude,
  });
  return row ? mapEpisodeFromPrisma(row) : null;
}

export async function listEpisodes(): Promise<Episode[]> {
  const prisma = getPrisma();
  if (!prisma) {
    if (isDatabaseConfigured()) {
      throw new Error(
        "Database client is out of date. Stop the dev server, run npx prisma generate, then npm run dev again."
      );
    }
    return fileStore().episodes;
  }

  await ensureDefaultWorkspace(prisma);
  const rows = await prisma.episode.findMany({
    include: episodeInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapEpisodeFromPrisma);
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
  const episode = await fetchEpisode(id);
  return episode ?? undefined;
}

export async function upsertEpisode(episode: Episode): Promise<Episode> {
  const prisma = getPrisma();
  if (!prisma) {
    const s = fileStore();
    const idx = s.episodes.findIndex((e) => e.id === episode.id);
    if (idx >= 0) s.episodes[idx] = episode;
    else s.episodes.unshift(episode);
    persistEpisodes(s.episodes);
    return episode;
  }

  await ensureDefaultWorkspace(prisma);
  const data = episodeScalarData({
    ...episode,
    projectId: episode.projectId || DEFAULT_PROJECT_ID,
  });

  await prisma.episode.upsert({
    where: { id: episode.id },
    create: { id: episode.id, ...data },
    update: data,
  });
  await syncEpisodeRelations(episode.id, episode);
  return (await fetchEpisode(episode.id)) ?? episode;
}

export async function updateEpisode(
  id: string,
  patch: Partial<Episode>
): Promise<Episode | null> {
  const existing = await fetchEpisode(id);
  if (!existing) return null;
  const next = { ...existing, ...patch };
  return upsertEpisode(next);
}

export async function createUploadingEpisode(input: {
  title: string;
  mediaType: Episode["mediaType"];
  fileName: string;
  projectId?: string;
}): Promise<Episode> {
  const episode: Episode = {
    id: `ep_${Date.now()}`,
    projectId: input.projectId ?? DEFAULT_PROJECT_ID,
    title: input.title,
    status: "uploading",
    mediaType: input.mediaType,
    durationSeconds: 0,
    createdAt: new Date().toISOString(),
    thumbnailGradient: "from-violet-500 to-blue-600",
    downloads: 0,
    fileName: input.fileName,
  };
  return upsertEpisode(episode);
}

export async function listClipsByEpisode(episodeId: string): Promise<Clip[]> {
  const prisma = getPrisma();
  if (!prisma) {
    return fileStore()
      .clips.filter((c) => c.episodeId === episodeId)
      .sort(
        (a, b) =>
          b.viralityScore - a.viralityScore ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  const rows = await prisma.clip.findMany({
    where: { episodeId },
    orderBy: [{ viralityScore: "desc" }, { createdAt: "desc" }],
  });
  return rows.map(mapClipFromPrisma);
}

export async function listAllClipIds(): Promise<string[]> {
  const prisma = getPrisma();
  if (!prisma) return fileStore().clips.map((c) => c.id);
  const rows = await prisma.clip.findMany({ select: { id: true } });
  return rows.map((r) => r.id);
}

export async function listExportedClips(): Promise<Clip[]> {
  const prisma = getPrisma();
  if (!prisma) {
    return fileStore()
      .clips.filter(
        (c) => c.exportStatus === "ready" && Boolean(c.exportedVideoUrl)
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  const rows = await prisma.clip.findMany({
    where: {
      exportStatus: "ready",
      exportedVideoUrl: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapClipFromPrisma);
}

export async function getClip(id: string): Promise<Clip | null> {
  const prisma = getPrisma();
  if (!prisma) {
    return fileStore().clips.find((c) => c.id === id) ?? null;
  }
  const row = await prisma.clip.findUnique({ where: { id } });
  return row ? mapClipFromPrisma(row) : null;
}

export async function upsertClip(clip: Clip): Promise<Clip> {
  const prisma = getPrisma();
  if (!prisma) {
    const s = fileStore();
    const idx = s.clips.findIndex((c) => c.id === clip.id);
    if (idx >= 0) s.clips[idx] = clip;
    else s.clips.unshift(clip);
    persistClips(s.clips);
    return clip;
  }

  const data = clipCreateData(clip);
  await prisma.clip.upsert({
    where: { id: clip.id },
    create: data,
    update: {
      title: data.title,
      startTime: data.startTime,
      endTime: data.endTime,
      duration: data.duration,
      viralityScore: data.viralityScore,
      retentionScore: data.retentionScore,
      hook: data.hook,
      reason: data.reason,
      emotion: data.emotion,
      topic: data.topic,
      hashtags: data.hashtags,
      youtubeTitle: data.youtubeTitle,
      description: data.description,
      bestQuote: data.bestQuote,
      exportedVideoUrl: data.exportedVideoUrl,
      exportStatus: data.exportStatus,
      exportError: data.exportError,
      youtubeVideoId: data.youtubeVideoId,
      youtubeUrl: data.youtubeUrl,
      youtubePrivacy: data.youtubePrivacy,
      youtubeUploadStatus: data.youtubeUploadStatus,
      youtubeUploadError: data.youtubeUploadError,
      youtubeUploadedAt: data.youtubeUploadedAt,
    },
  });
  return (await getClip(clip.id)) ?? clip;
}

export async function updateClip(
  id: string,
  patch: Partial<Clip>
): Promise<Clip | null> {
  const existing = await getClip(id);
  if (!existing) return null;
  return upsertClip({ ...existing, ...patch });
}

export async function replaceClipsForEpisode(
  episodeId: string,
  clips: Clip[]
): Promise<Clip[]> {
  const prisma = getPrisma();
  if (!prisma) {
    const s = fileStore();
    s.clips = s.clips.filter((c) => c.episodeId !== episodeId);
    s.clips.unshift(...clips);
    persistClips(s.clips);
    return listClipsByEpisode(episodeId);
  }

  await prisma.clip.deleteMany({ where: { episodeId } });
  if (clips.length) {
    await prisma.clip.createMany({
      data: clips.map(clipCreateData),
    });
  }
  return listClipsByEpisode(episodeId);
}

export async function deleteClipsForEpisode(episodeId: string): Promise<void> {
  const prisma = getPrisma();
  if (!prisma) {
    const s = fileStore();
    s.clips = s.clips.filter((c) => c.episodeId !== episodeId);
    persistClips(s.clips);
    return;
  }
  await prisma.clip.deleteMany({ where: { episodeId } });
}

export type { ClipExportStatus };

const DEMO_TRANSCRIPT = `Welcome to this episode. Today we're diving into what actually moves the needle for podcast creators in 2026.

[00:01:12] The first mistake is uploading without a plan for chapters, clips, and distribution. Treat upload as the start of a content system, not the end of production.

[00:04:45] Transcription is the foundation. Once you have a clean transcript, you can generate show notes, titles, social posts, and strategy reports in minutes instead of hours.

[00:09:20] Summary is not just a TL;DR for lazy listeners — it's a decision artifact for your team. What was the thesis? What quotes travel? What should we publish next?

[00:14:05] If you're watching the video version, notice how we pace cold opens. The first thirty seconds should create tension, not housekeeping.

[00:18:40] Closing thought: the creators who win aren't the ones who publish more — they're the ones who learn faster from every episode.`;

export function buildDemoSummary(title: string): EpisodeSummary {
  return {
    tldr: `A concise breakdown of “${title}” covering the core thesis, standout moments, and actionable takeaways for podcast creators.`,
    keyPoints: [
      "Upload is the start of a distribution system, not the finish line",
      "Transcripts unlock show notes, clips, and strategy in minutes",
      "Summaries help teams decide what to amplify next",
      "Cold opens should create tension, not housekeeping",
    ],
    topics: ["podcast workflow", "AI transcription", "content strategy"],
  };
}

export function buildDemoSegments(): TranscriptSegment[] {
  return [
    { start: 0, end: 72, text: "Welcome and framing for the episode." },
    {
      start: 72,
      end: 285,
      text: "Why upload should kick off a content system.",
    },
    {
      start: 285,
      end: 560,
      text: "Transcription as the foundation for AI outputs.",
    },
    {
      start: 560,
      end: 845,
      text: "Summaries as decision artifacts for teams.",
    },
    { start: 845, end: 1085, text: "Cold open pacing for video podcasts." },
    {
      start: 1085,
      end: 1240,
      text: "Closing: learn faster from every episode.",
    },
  ];
}

export function getDemoTranscript() {
  return DEMO_TRANSCRIPT;
}

export function isDemoMode() {
  return (
    process.env.DEMO_MODE === "true" ||
    !process.env.OPENAI_API_KEY ||
    process.env.OPENAI_API_KEY === ""
  );
}
