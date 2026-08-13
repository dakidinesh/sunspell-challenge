import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { Readable } from "stream";
import { google } from "googleapis";
import { getPrisma } from "@/lib/db";
import { getClip, getEpisode, updateClip, updateEpisode } from "@/lib/demo/store";
import type {
  Clip,
  Episode,
  YoutubePrivacyStatus,
  YoutubeUploadStatus,
} from "@/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const AUTH_FILE = path.join(DATA_DIR, "youtube-auth.json");

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
];

type StoredTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiryDate: number | null;
};

function requireGoogleEnv() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    "http://localhost:3000/api/youtube/callback";
  if (!clientId || !clientSecret) {
    throw new Error(
      "Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
    );
  }
  return { clientId, clientSecret, redirectUri };
}

function createOAuthClient() {
  const { clientId, clientSecret, redirectUri } = requireGoogleEnv();
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

function loadTokensFromFile(): StoredTokens | null {
  try {
    if (!existsSync(AUTH_FILE)) return null;
    const raw = JSON.parse(readFileSync(AUTH_FILE, "utf8")) as StoredTokens;
    if (!raw?.accessToken) return null;
    return {
      accessToken: raw.accessToken,
      refreshToken: raw.refreshToken ?? null,
      expiryDate: raw.expiryDate ?? null,
    };
  } catch {
    return null;
  }
}

function saveTokensToFile(tokens: StoredTokens) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(AUTH_FILE, JSON.stringify(tokens, null, 2), "utf8");
}

function clearTokensFile() {
  try {
    if (existsSync(AUTH_FILE)) writeFileSync(AUTH_FILE, "{}", "utf8");
  } catch {
    // ignore
  }
}

async function loadTokensFromPrisma(): Promise<StoredTokens | null> {
  const prisma = getPrisma();
  if (!prisma) return null;
  try {
    const row = await prisma.youTubeConnection.findUnique({
      where: { id: "workspace" },
    });
    if (!row?.accessToken) return null;
    return {
      accessToken: row.accessToken,
      refreshToken: row.refreshToken,
      expiryDate: row.expiryDate ? row.expiryDate.getTime() : null,
    };
  } catch {
    return null;
  }
}

async function saveTokensToPrisma(tokens: StoredTokens) {
  const prisma = getPrisma();
  if (!prisma) return;
  try {
    await prisma.youTubeConnection.upsert({
      where: { id: "workspace" },
      create: {
        id: "workspace",
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiryDate: tokens.expiryDate ? new Date(tokens.expiryDate) : null,
      },
      update: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiryDate: tokens.expiryDate ? new Date(tokens.expiryDate) : null,
      },
    });
  } catch {
    // optional dual-write
  }
}

async function clearTokensPrisma() {
  const prisma = getPrisma();
  if (!prisma) return;
  try {
    await prisma.youTubeConnection.deleteMany({ where: { id: "workspace" } });
  } catch {
    // ignore
  }
}

async function loadTokens(): Promise<StoredTokens | null> {
  if (getPrisma()) {
    return (await loadTokensFromPrisma()) ?? loadTokensFromFile();
  }
  return loadTokensFromFile();
}

async function persistTokens(tokens: StoredTokens) {
  if (getPrisma()) {
    await saveTokensToPrisma(tokens);
  } else {
    saveTokensToFile(tokens);
  }
}

async function clearTokens() {
  if (getPrisma()) {
    await clearTokensPrisma();
  } else {
    clearTokensFile();
  }
}

export function getDefaultPrivacy(): YoutubePrivacyStatus {
  const v = (process.env.YOUTUBE_DEFAULT_PRIVACY || "private").toLowerCase();
  if (v === "public" || v === "unlisted" || v === "private") return v;
  return "private";
}

export function getAuthUrl(state: string) {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

export async function exchangeCode(code: string) {
  const client = createOAuthClient();
  const { tokens } = await client.getToken(code);
  if (!tokens.access_token) {
    throw new Error("Google did not return an access token.");
  }
  const stored: StoredTokens = {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? null,
    expiryDate: tokens.expiry_date ?? null,
  };
  // Keep prior refresh token if Google omits it on re-consent
  if (!stored.refreshToken) {
    const prev = await loadTokens();
    if (prev?.refreshToken) stored.refreshToken = prev.refreshToken;
  }
  await persistTokens(stored);
  return stored;
}

export async function isConnected() {
  const tokens = await loadTokens();
  return Boolean(tokens?.accessToken || tokens?.refreshToken);
}

export async function disconnect() {
  await clearTokens();
}

async function getAuthorizedClient() {
  const tokens = await loadTokens();
  if (!tokens?.accessToken && !tokens?.refreshToken) {
    const err = new Error("YouTube is not connected. Connect Google in Settings first.");
    (err as Error & { code?: string }).code = "YOUTUBE_NOT_CONNECTED";
    throw err;
  }

  const client = createOAuthClient();
  client.setCredentials({
    access_token: tokens!.accessToken,
    refresh_token: tokens!.refreshToken ?? undefined,
    expiry_date: tokens!.expiryDate ?? undefined,
  });

  const expiry = tokens!.expiryDate ?? 0;
  const needsRefresh = !expiry || expiry < Date.now() + 60_000;
  if (needsRefresh) {
    if (!tokens!.refreshToken) {
      const err = new Error(
        "YouTube access expired and no refresh token is stored. Reconnect Google."
      );
      (err as Error & { code?: string }).code = "YOUTUBE_TOKEN_EXPIRED";
      throw err;
    }
    try {
      const { credentials } = await client.refreshAccessToken();
      const next: StoredTokens = {
        accessToken: credentials.access_token || tokens!.accessToken,
        refreshToken: credentials.refresh_token || tokens!.refreshToken,
        expiryDate: credentials.expiry_date ?? null,
      };
      await persistTokens(next);
      client.setCredentials({
        access_token: next.accessToken,
        refresh_token: next.refreshToken ?? undefined,
        expiry_date: next.expiryDate ?? undefined,
      });
    } catch {
      const err = new Error(
        "Could not refresh YouTube access. Reconnect Google in Settings."
      );
      (err as Error & { code?: string }).code = "YOUTUBE_TOKEN_EXPIRED";
      throw err;
    }
  }

  return client;
}

/** Authorized OAuth2 client for YouTube Data API calls (upload + comments). */
export async function getYoutubeAuthClient() {
  return getAuthorizedClient();
}

function mapYoutubeError(err: unknown): Error {
  const anyErr = err as {
    code?: string | number;
    message?: string;
    errors?: { reason?: string; message?: string }[];
    response?: { data?: { error?: { message?: string; errors?: { reason?: string }[] } } };
  };
  const apiMsg =
    anyErr.response?.data?.error?.message ||
    anyErr.errors?.[0]?.message ||
    anyErr.message ||
    "YouTube upload failed";
  const reason =
    anyErr.response?.data?.error?.errors?.[0]?.reason ||
    anyErr.errors?.[0]?.reason ||
    "";

  if (
    String(anyErr.code) === "YOUTUBE_NOT_CONNECTED" ||
    (err as Error & { code?: string }).code === "YOUTUBE_NOT_CONNECTED"
  ) {
    return err as Error;
  }
  if (reason.includes("auth") || /invalid.?grant|unauthorized/i.test(apiMsg)) {
    const e = new Error("YouTube authorization failed. Reconnect Google and try again.");
    (e as Error & { code?: string }).code = "YOUTUBE_AUTH_FAILED";
    return e;
  }
  if (/quota/i.test(apiMsg) || reason === "quotaExceeded") {
    return new Error("YouTube API quota exceeded. Try again later.");
  }
  if (/timeout|ETIMEDOUT|ECONNRESET/i.test(apiMsg)) {
    return new Error("YouTube upload timed out. Check your connection and retry.");
  }
  return new Error(apiMsg);
}

async function downloadMedia(url: string, label = "media"): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? `${label} file was not found on storage (R2).`
        : `Failed to download ${label} (${res.status}).`
    );
  }
  const ab = await res.arrayBuffer();
  if (!ab.byteLength) {
    throw new Error(`Downloaded ${label} file is empty.`);
  }
  return Buffer.from(ab);
}

function mimeFromUrl(url: string, fallback = "video/mp4") {
  const lower = url.toLowerCase();
  if (lower.includes(".webm")) return "video/webm";
  if (lower.includes(".mov")) return "video/quicktime";
  if (lower.includes(".m4v")) return "video/x-m4v";
  if (lower.includes(".mp3") || lower.includes(".m4a") || lower.includes(".wav")) {
    return "audio/mpeg";
  }
  return fallback;
}

function tagsFromHashtags(hashtags: string[]) {
  return hashtags
    .map((t) => t.replace(/^#/, "").trim())
    .filter(Boolean)
    .slice(0, 15);
}

async function setClipUploadStage(
  clipId: string,
  status: YoutubeUploadStatus,
  extra: Partial<Clip> = {}
) {
  return updateClip(clipId, {
    youtubeUploadStatus: status,
    youtubeUploadError: status === "failed" ? extra.youtubeUploadError ?? null : null,
    ...extra,
  });
}

async function setEpisodeUploadStage(
  episodeId: string,
  status: YoutubeUploadStatus,
  extra: Partial<Episode> = {}
) {
  return updateEpisode(episodeId, {
    youtubeUploadStatus: status,
    youtubeUploadError: status === "failed" ? extra.youtubeUploadError ?? null : null,
    ...extra,
  });
}

export async function uploadClipVideo(input: {
  clipId: string;
  privacyStatus: YoutubePrivacyStatus;
}): Promise<Clip> {
  const clip = await getClip(input.clipId);
  if (!clip) {
    throw new Error("Clip not found.");
  }
  if (clip.exportStatus !== "ready" || !clip.exportedVideoUrl) {
    throw new Error("Clip must be exported before uploading to YouTube.");
  }
  if (!clip.youtubeTitle?.trim()) {
    throw new Error("Clip is missing a YouTube title.");
  }

  try {
    await setClipUploadStage(input.clipId, "connecting");
    const auth = await getAuthorizedClient();
    const youtube = google.youtube({ version: "v3", auth });

    await setClipUploadStage(input.clipId, "downloading");
    const body = await downloadMedia(clip.exportedVideoUrl, "Exported clip");

    await setClipUploadStage(input.clipId, "uploading");
    const title = clip.youtubeTitle.slice(0, 100);
    const description = (clip.description || "").slice(0, 5000);
    const tags = tagsFromHashtags(clip.hashtags ?? []);

    const res = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title,
          description,
          tags,
          categoryId: "27",
          defaultLanguage: "en",
          defaultAudioLanguage: "en",
        },
        status: {
          privacyStatus: input.privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        mimeType: mimeFromUrl(clip.exportedVideoUrl),
        body: Readable.from(body),
      },
    });

    await setClipUploadStage(input.clipId, "finalizing");
    const videoId = res.data.id;
    if (!videoId) {
      throw new Error("YouTube did not return a video ID.");
    }
    const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const updated = await updateClip(input.clipId, {
      youtubeVideoId: videoId,
      youtubeUrl,
      youtubePrivacy: input.privacyStatus,
      youtubeUploadStatus: "ready",
      youtubeUploadError: null,
      youtubeUploadedAt: new Date().toISOString(),
    });
    if (!updated) throw new Error("Failed to save YouTube metadata.");
    return updated;
  } catch (err) {
    const mapped = mapYoutubeError(err);
    await setClipUploadStage(input.clipId, "failed", {
      youtubeUploadError: mapped.message,
    });
    throw mapped;
  }
}

export async function uploadEpisodeVideo(input: {
  episodeId: string;
  privacyStatus: YoutubePrivacyStatus;
}): Promise<Episode> {
  const episode = await getEpisode(input.episodeId);
  if (!episode) {
    throw new Error("Episode not found.");
  }
  if (!episode.mediaUrl) {
    throw new Error("Episode has no media URL. Upload media with R2 configured first.");
  }
  if (episode.mediaType === "audio") {
    throw new Error(
      "YouTube upload requires video. This episode is audio-only."
    );
  }

  try {
    await setEpisodeUploadStage(input.episodeId, "connecting");
    const auth = await getAuthorizedClient();
    const youtube = google.youtube({ version: "v3", auth });

    await setEpisodeUploadStage(input.episodeId, "downloading");
    const body = await downloadMedia(episode.mediaUrl, "Episode");

    await setEpisodeUploadStage(input.episodeId, "uploading");
    const title = episode.title.slice(0, 100);
    const description = (
      episode.description ||
      episode.summary?.tldr ||
      `Full episode: ${episode.title}`
    ).slice(0, 5000);
    const tags = tagsFromHashtags(episode.summary?.topics ?? ["podcast"]);

    const res = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title,
          description,
          tags,
          categoryId: "27",
          defaultLanguage: "en",
          defaultAudioLanguage: "en",
        },
        status: {
          privacyStatus: input.privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        mimeType: mimeFromUrl(episode.mediaUrl),
        body: Readable.from(body),
      },
    });

    await setEpisodeUploadStage(input.episodeId, "finalizing");
    const videoId = res.data.id;
    if (!videoId) {
      throw new Error("YouTube did not return a video ID.");
    }
    const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const updated = await updateEpisode(input.episodeId, {
      youtubeVideoId: videoId,
      youtubeUrl,
      youtubePrivacy: input.privacyStatus,
      youtubeUploadStatus: "ready",
      youtubeUploadError: null,
      youtubeUploadedAt: new Date().toISOString(),
      status: "published",
      publishedAt: new Date().toISOString(),
    });
    if (!updated) throw new Error("Failed to save YouTube metadata.");
    return updated;
  } catch (err) {
    const mapped = mapYoutubeError(err);
    await setEpisodeUploadStage(input.episodeId, "failed", {
      youtubeUploadError: mapped.message,
    });
    throw mapped;
  }
}

export async function uploadYoutubeThumbnail(input: {
  youtubeVideoId: string;
  imageUrl: string;
}): Promise<void> {
  const auth = await getAuthorizedClient();
  const youtube = google.youtube({ version: "v3", auth });
  const res = await fetch(input.imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to download thumbnail image (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await youtube.thumbnails.set({
    videoId: input.youtubeVideoId,
    media: {
      mimeType: "image/png",
      body: Readable.from(buf),
    },
  });
}
