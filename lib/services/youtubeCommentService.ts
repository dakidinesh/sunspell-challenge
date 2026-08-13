import { google, youtube_v3 } from "googleapis";
import { getPrisma } from "@/lib/db";
import { getYoutubeAuthClient } from "@/lib/services/youtubeService";
import type { CommentCategory, YouTubeComment, YoutubeUploadedVideo } from "@/types";

type CommentRow = {
  youtubeCommentId: string;
  youtubeVideoId: string;
  authorName: string;
  authorChannelId: string | null;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: Date;
  updatedAtYt: Date | null;
  parentCommentId: string | null;
  isChannelOwner: boolean;
};

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) {
    const err = Object.assign(
      new Error("Database is required for Audience Insights. Set DATABASE_URL."),
      { status: 503 }
    );
    throw err;
  }
  return prisma;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      const status =
        (err as { code?: number; response?: { status?: number } }).code ??
        (err as { response?: { status?: number } }).response?.status;
      const retryable =
        status === 429 ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504;
      if (!retryable || i === attempts - 1) throw err;
      await sleep(800 * Math.pow(2, i));
    }
  }
  throw last;
}

function mapYoutubeCommentError(err: unknown): Error {
  const anyErr = err as {
    code?: string | number;
    message?: string;
    errors?: { reason?: string; message?: string }[];
    response?: {
      status?: number;
      data?: { error?: { message?: string; errors?: { reason?: string }[] } };
    };
  };
  const apiMsg =
    anyErr.response?.data?.error?.message ||
    anyErr.errors?.[0]?.message ||
    anyErr.message ||
    "Failed to fetch YouTube comments";
  const reason =
    anyErr.response?.data?.error?.errors?.[0]?.reason ||
    anyErr.errors?.[0]?.reason ||
    "";
  const code = (err as Error & { code?: string }).code;

  if (
    code === "YOUTUBE_NOT_CONNECTED" ||
    code === "YOUTUBE_TOKEN_EXPIRED" ||
    code === "YOUTUBE_AUTH_FAILED"
  ) {
    return Object.assign(
      new Error(
        "Reconnect YouTube in Settings to fetch comments (comments require an updated Google permission)."
      ),
      { status: 401, code }
    );
  }

  if (
    reason === "insufficientPermissions" ||
    reason === "authError" ||
    /insufficient.?permission|forbidden|unauthorized|invalid.?grant/i.test(apiMsg)
  ) {
    return Object.assign(
      new Error(
        "Reconnect YouTube in Settings to fetch comments (comments require an updated Google permission)."
      ),
      { status: 401, code: "YOUTUBE_SCOPE_REQUIRED" }
    );
  }

  if (/quota/i.test(apiMsg) || reason === "quotaExceeded") {
    return Object.assign(new Error("YouTube API quota exceeded. Try again later."), {
      status: 429,
      code: "YOUTUBE_QUOTA",
    });
  }

  if (/disabled|comments.?are.?disabled/i.test(apiMsg) || reason === "commentsDisabled") {
    return Object.assign(new Error("Comments are disabled on this video."), {
      status: 400,
      code: "COMMENTS_DISABLED",
    });
  }

  return Object.assign(new Error(apiMsg), { status: 502 });
}

function parseSnippet(
  youtubeVideoId: string,
  comment: youtube_v3.Schema$Comment,
  parentCommentId: string | null,
  replyCount: number,
  channelId?: string | null
): CommentRow | null {
  const id = comment.id;
  const sn = comment.snippet;
  if (!id || !sn) return null;
  const text = (sn.textOriginal || sn.textDisplay || "").trim();
  if (!text) return null;
  const authorChannelId = sn.authorChannelId?.value ?? null;
  return {
    youtubeCommentId: id,
    youtubeVideoId,
    authorName: sn.authorDisplayName || "Unknown",
    authorChannelId,
    text,
    likeCount: sn.likeCount ?? 0,
    replyCount,
    publishedAt: sn.publishedAt ? new Date(sn.publishedAt) : new Date(),
    updatedAtYt: sn.updatedAt ? new Date(sn.updatedAt) : null,
    parentCommentId,
    isChannelOwner: Boolean(
      channelId && authorChannelId && channelId === authorChannelId
    ),
  };
}

function fromTopLevel(
  youtubeVideoId: string,
  thread: youtube_v3.Schema$CommentThread
): CommentRow[] {
  const rows: CommentRow[] = [];
  const channelId = thread.snippet?.channelId ?? null;
  const top = thread.snippet?.topLevelComment;
  const replyCount = thread.snippet?.totalReplyCount ?? 0;
  if (top) {
    const row = parseSnippet(youtubeVideoId, top, null, replyCount, channelId);
    if (row) rows.push(row);
  }

  for (const reply of thread.replies?.comments ?? []) {
    const parentId = top?.id ?? reply.snippet?.parentId ?? null;
    const row = parseSnippet(youtubeVideoId, reply, parentId, 0, channelId);
    if (row) rows.push(row);
  }
  return rows;
}

async function fetchRemainingReplies(
  youtube: youtube_v3.Youtube,
  youtubeVideoId: string,
  parentId: string,
  alreadyHave: number,
  totalReplyCount: number,
  channelId?: string | null
): Promise<CommentRow[]> {
  if (totalReplyCount <= alreadyHave) return [];
  const rows: CommentRow[] = [];
  let pageToken: string | undefined;
  do {
    const res = await withRetry(() =>
      youtube.comments.list({
        part: ["snippet"],
        parentId,
        maxResults: 100,
        pageToken,
        textFormat: "plainText",
      })
    );
    for (const comment of res.data.items ?? []) {
      const row = parseSnippet(
        youtubeVideoId,
        comment,
        parentId,
        0,
        channelId
      );
      if (row) rows.push(row);
    }
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return rows;
}

export async function assertKnownYoutubeVideo(youtubeVideoId: string) {
  const prisma = requirePrisma();
  const [clip, episode] = await Promise.all([
    prisma.clip.findFirst({ where: { youtubeVideoId } }),
    prisma.episode.findFirst({ where: { youtubeVideoId } }),
  ]);
  if (!clip && !episode) {
    throw Object.assign(
      new Error("No uploaded clip or episode found for this YouTube video ID."),
      { status: 404 }
    );
  }
  return { clip, episode };
}

function toCommentDto(row: {
  id: string;
  youtubeCommentId: string;
  youtubeVideoId: string;
  authorName: string;
  authorChannelId: string | null;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: Date;
  updatedAtYt: Date | null;
  parentCommentId: string | null;
  isChannelOwner: boolean;
  category: string | null;
  createdAt: Date;
}): YouTubeComment {
  return {
    id: row.id,
    youtubeCommentId: row.youtubeCommentId,
    youtubeVideoId: row.youtubeVideoId,
    authorName: row.authorName,
    authorChannelId: row.authorChannelId,
    text: row.text,
    likeCount: row.likeCount,
    replyCount: row.replyCount,
    publishedAt: row.publishedAt.toISOString(),
    updatedAtYt: row.updatedAtYt?.toISOString() ?? null,
    parentCommentId: row.parentCommentId,
    isChannelOwner: row.isChannelOwner,
    category: (row.category as CommentCategory | null) ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listUploadedYoutubeVideos(): Promise<YoutubeUploadedVideo[]> {
  const prisma = requirePrisma();
  const [clips, episodes] = await Promise.all([
    prisma.clip.findMany({
      where: { youtubeVideoId: { not: null } },
      orderBy: { youtubeUploadedAt: "desc" },
    }),
    prisma.episode.findMany({
      where: { youtubeVideoId: { not: null } },
      orderBy: { youtubeUploadedAt: "desc" },
    }),
  ]);

  const videos: YoutubeUploadedVideo[] = [];
  for (const c of clips) {
    if (!c.youtubeVideoId) continue;
    videos.push({
      youtubeVideoId: c.youtubeVideoId,
      title: c.youtubeTitle || c.title,
      source: "clip",
      sourceId: c.id,
      youtubeUrl: c.youtubeUrl,
      uploadedAt: c.youtubeUploadedAt?.toISOString() ?? null,
    });
  }
  for (const e of episodes) {
    if (!e.youtubeVideoId) continue;
    videos.push({
      youtubeVideoId: e.youtubeVideoId,
      title: e.title,
      source: "episode",
      sourceId: e.id,
      youtubeUrl: e.youtubeUrl,
      uploadedAt: e.youtubeUploadedAt?.toISOString() ?? null,
    });
  }

  videos.sort((a, b) => {
    const ta = a.uploadedAt ? Date.parse(a.uploadedAt) : 0;
    const tb = b.uploadedAt ? Date.parse(b.uploadedAt) : 0;
    return tb - ta;
  });
  return videos;
}

export async function listComments(youtubeVideoId: string) {
  const prisma = requirePrisma();
  await assertKnownYoutubeVideo(youtubeVideoId);
  const rows = await prisma.youTubeComment.findMany({
    where: { youtubeVideoId },
    orderBy: [{ likeCount: "desc" }, { publishedAt: "desc" }],
  });
  const comments = rows.map(toCommentDto);
  const categoryCounts: Record<string, number> = {
    praise: 0,
    question: 0,
    suggestion: 0,
    complaint: 0,
    bug_report: 0,
    discussion: 0,
    spam: 0,
  };
  for (const c of comments) {
    if (c.category && categoryCounts[c.category] !== undefined) {
      categoryCounts[c.category] += 1;
    }
  }
  return { comments, categoryCounts, total: comments.length };
}

export async function fetchAndStoreComments(youtubeVideoId: string) {
  const prisma = requirePrisma();
  await assertKnownYoutubeVideo(youtubeVideoId);

  let auth;
  try {
    auth = await getYoutubeAuthClient();
  } catch (err) {
    throw mapYoutubeCommentError(err);
  }

  const youtube = google.youtube({ version: "v3", auth });
  const collected: CommentRow[] = [];
  let pageToken: string | undefined;

  try {
    do {
      const res = await withRetry(() =>
        youtube.commentThreads.list({
          part: ["snippet", "replies"],
          videoId: youtubeVideoId,
          maxResults: 100,
          pageToken,
          textFormat: "plainText",
          order: "time",
        })
      );

      for (const thread of res.data.items ?? []) {
        const fromThread = fromTopLevel(youtubeVideoId, thread);
        collected.push(...fromThread);

        const topId = thread.snippet?.topLevelComment?.id;
        const totalReplies = thread.snippet?.totalReplyCount ?? 0;
        const embedded = thread.replies?.comments?.length ?? 0;
        if (topId && totalReplies > embedded) {
          const extra = await fetchRemainingReplies(
            youtube,
            youtubeVideoId,
            topId,
            embedded,
            totalReplies,
            thread.snippet?.channelId
          );
          // Dedupe by youtubeCommentId within this fetch
          const seen = new Set(fromThread.map((r) => r.youtubeCommentId));
          for (const row of extra) {
            if (!seen.has(row.youtubeCommentId)) {
              collected.push(row);
              seen.add(row.youtubeCommentId);
            }
          }
        }
      }

      pageToken = res.data.nextPageToken ?? undefined;
    } while (pageToken);
  } catch (err) {
    throw mapYoutubeCommentError(err);
  }

  // Upsert all; preserve existing category on update
  const byId = new Map<string, CommentRow>();
  for (const row of collected) {
    byId.set(row.youtubeCommentId, row);
  }

  let upserted = 0;
  for (const row of byId.values()) {
    await prisma.youTubeComment.upsert({
      where: { youtubeCommentId: row.youtubeCommentId },
      create: {
        youtubeCommentId: row.youtubeCommentId,
        youtubeVideoId: row.youtubeVideoId,
        authorName: row.authorName,
        authorChannelId: row.authorChannelId,
        text: row.text,
        likeCount: row.likeCount,
        replyCount: row.replyCount,
        publishedAt: row.publishedAt,
        updatedAtYt: row.updatedAtYt,
        parentCommentId: row.parentCommentId,
        isChannelOwner: row.isChannelOwner,
      },
      update: {
        authorName: row.authorName,
        authorChannelId: row.authorChannelId,
        text: row.text,
        likeCount: row.likeCount,
        replyCount: row.replyCount,
        publishedAt: row.publishedAt,
        updatedAtYt: row.updatedAtYt,
        parentCommentId: row.parentCommentId,
        isChannelOwner: row.isChannelOwner,
      },
    });
    upserted += 1;
  }

  const listed = await listComments(youtubeVideoId);
  return { count: upserted, ...listed };
}
