import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NodeHttpHandler } from "@smithy/node-http-handler";
import { Agent as HttpsAgent } from "https";
import { createWriteStream } from "fs";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";

function r2Env() {
  const accountId = process.env.CF_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.CF_R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.CF_R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.CF_R2_BUCKET?.trim();
  const publicBaseUrl = process.env.CF_R2_PUBLIC_BASE_URL?.trim()?.replace(/\/$/, "");
  return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl };
}

export function isR2Configured() {
  const e = r2Env();
  return Boolean(
    e.accountId && e.accessKeyId && e.secretAccessKey && e.bucket && e.publicBaseUrl
  );
}

function getR2Client() {
  const { accountId, accessKeyId, secretAccessKey } = r2Env();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 is not configured.");
  }
  // R2 + AWS SDK v3: disable flexible checksums; prefer HTTP/1.1 to avoid TLS MAC errors
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    requestHandler: new NodeHttpHandler({
      httpsAgent: new HttpsAgent({
        keepAlive: true,
        maxSockets: 25,
        ALPNProtocols: ["http/1.1"],
      }),
      connectionTimeout: 15_000,
      requestTimeout: 120_000,
    }),
  });
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "media.bin";
}

function isTlsError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  return (
    /bad record mac/i.test(msg) ||
    /EPROTO/i.test(msg) ||
    /SSL/i.test(code) ||
    /ERR_SSL/i.test(code)
  );
}

async function putWithRetry(
  client: S3Client,
  command: PutObjectCommand,
  label: string
) {
  let lastErr: unknown;
  const attempts = 3;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const activeClient = attempt === 1 ? client : getR2Client();
      await activeClient.send(command);
      return;
    } catch (err) {
      lastErr = err;
      // #region agent log
      fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "0936d9",
        },
        body: JSON.stringify({
          sessionId: "0936d9",
          runId: "post-fix",
          hypothesisId: "A",
          location: "lib/storage/r2.ts:putWithRetry",
          message: "R2 put failed",
          data: {
            label,
            attempt,
            tlsError: isTlsError(err),
            errorMessage:
              err instanceof Error
                ? err.message.slice(0, 300)
                : String(err).slice(0, 300),
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion

      if (!isTlsError(err) || attempt === attempts) break;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr;
}

export async function uploadEpisodeMedia(input: {
  file: File | Blob;
  episodeId: string;
  fileName: string;
}): Promise<{ key: string; mediaUrl: string }> {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 is not configured.");
  }

  const { bucket, publicBaseUrl } = r2Env();
  const key = `episodes/${input.episodeId}/${safeFileName(input.fileName)}`;
  const body = Buffer.from(await input.file.arrayBuffer());
  const contentType =
    input.file instanceof File && input.file.type
      ? input.file.type
      : "application/octet-stream";

  // #region agent log
  fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "0936d9",
    },
    body: JSON.stringify({
      sessionId: "0936d9",
      runId: "post-fix",
      hypothesisId: "A",
      location: "lib/storage/r2.ts:uploadEpisodeMedia",
      message: "Starting R2 episode upload",
      data: {
        episodeId: input.episodeId,
        bytes: body.length,
        contentType,
        key,
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  const client = getR2Client();
  await putWithRetry(
    client,
    new PutObjectCommand({
      Bucket: bucket!,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
    "episode"
  );

  // #region agent log
  fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "0936d9",
    },
    body: JSON.stringify({
      sessionId: "0936d9",
      runId: "post-fix",
      hypothesisId: "A",
      location: "lib/storage/r2.ts:uploadEpisodeMedia.ok",
      message: "R2 episode upload ok",
      data: { key },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  return {
    key,
    mediaUrl: `${publicBaseUrl}/${key}`,
  };
}

/** Presigned PUT so the browser can upload large files directly to R2 (bypasses Vercel body limits). */
export async function createEpisodeUploadTarget(input: {
  episodeId: string;
  fileName: string;
  contentType: string;
}): Promise<{ key: string; mediaUrl: string; uploadUrl: string }> {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 is not configured.");
  }

  const { bucket, publicBaseUrl } = r2Env();
  const key = `episodes/${input.episodeId}/${safeFileName(input.fileName)}`;
  const contentType = input.contentType || "application/octet-stream";
  const client = getR2Client();
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket!,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: 600 }
  );

  return {
    key,
    mediaUrl: `${publicBaseUrl}/${key}`,
    uploadUrl,
  };
}

export async function uploadClipMedia(input: {
  episodeId: string;
  clipId: string;
  body: Buffer;
}): Promise<{ key: string; mediaUrl: string }> {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 is not configured.");
  }

  const { bucket, publicBaseUrl } = r2Env();
  const key = `clips/${input.episodeId}/${input.clipId}.mp4`;
  const client = getR2Client();
  await putWithRetry(
    client,
    new PutObjectCommand({
      Bucket: bucket!,
      Key: key,
      Body: input.body,
      ContentType: "video/mp4",
    }),
    "clip"
  );

  return {
    key,
    mediaUrl: `${publicBaseUrl}/${key}`,
  };
}

export async function uploadThumbnailMedia(input: {
  sourceType: "episode" | "clip";
  sourceId: string;
  conceptId: string;
  index: number;
  body: Buffer;
}): Promise<{ key: string; mediaUrl: string }> {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 is not configured.");
  }

  const { bucket, publicBaseUrl } = r2Env();
  const key = `thumbnails/${input.sourceType}/${input.sourceId}/${input.conceptId}_${input.index}_${Date.now()}.png`;
  const client = getR2Client();
  await putWithRetry(
    client,
    new PutObjectCommand({
      Bucket: bucket!,
      Key: key,
      Body: input.body,
      ContentType: "image/png",
    }),
    "thumbnail"
  );

  return {
    key,
    mediaUrl: `${publicBaseUrl}/${key}`,
  };
}

export async function downloadMediaToFile(
  mediaUrl: string,
  destPath: string
): Promise<void> {
  await mkdir(path.dirname(destPath), { recursive: true });

  try {
    const res = await fetch(mediaUrl);
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(destPath, buf);
    return;
  } catch (fetchErr) {
    if (!isR2Configured()) throw fetchErr;
    const { publicBaseUrl, bucket } = r2Env();
    if (!publicBaseUrl || !mediaUrl.startsWith(`${publicBaseUrl}/`)) {
      throw fetchErr;
    }
    const key = mediaUrl.slice(publicBaseUrl.length + 1);
    const client = getR2Client();
    const obj = await client.send(
      new GetObjectCommand({ Bucket: bucket!, Key: key })
    );
    if (!obj.Body) {
      throw new Error("R2 object body was empty.");
    }
    const body = obj.Body as Readable;
    await pipeline(body, createWriteStream(destPath));
  }
}
