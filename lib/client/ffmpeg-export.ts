"use client";

import type { FFmpeg } from "@ffmpeg/ffmpeg";

let ffmpegSingleton: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

async function getFFmpeg(onLog?: (message: string) => void): Promise<FFmpeg> {
  if (ffmpegSingleton?.loaded) return ffmpegSingleton;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const { toBlobURL } = await import("@ffmpeg/util");
    const ffmpeg = new FFmpeg();
    ffmpeg.on("log", ({ message }) => onLog?.(message));

    // Single-thread core — works on Vercel without COOP/COEP headers
    const baseURL = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    });
    ffmpegSingleton = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

export type BrowserExportStage =
  | "queued"
  | "downloading"
  | "processing"
  | "uploading"
  | "ready";

/**
 * Cut a horizontal clip in the browser with FFmpeg.wasm, then upload via API.
 */
export async function exportClipInBrowser(input: {
  clipId: string;
  mediaUrl: string;
  startTime: number;
  endTime: number;
  onStage?: (stage: BrowserExportStage) => void;
}): Promise<{ clip: unknown; url: string }> {
  const duration = input.endTime - input.startTime;
  if (!(duration > 0)) {
    throw new Error("Invalid clip timestamps.");
  }

  input.onStage?.("queued");
  input.onStage?.("downloading");

  const sourceUrl = `/api/media/proxy?url=${encodeURIComponent(input.mediaUrl)}`;
  const sourceRes = await fetch(sourceUrl);
  if (!sourceRes.ok) {
    const err = await sourceRes.json().catch(() => ({}));
    throw new Error(
      (err as { error?: string }).error ||
        "Failed to download source video for export."
    );
  }
  const sourceBlob = await sourceRes.blob();

  input.onStage?.("processing");
  const { fetchFile } = await import("@ffmpeg/util");
  const ffmpeg = await getFFmpeg();

  const inputName = "input.mp4";
  const outputName = "output.mp4";
  await ffmpeg.writeFile(inputName, await fetchFile(sourceBlob));

  // Accurate cut (re-encode). Falls back to stream copy if encode fails.
  try {
    await ffmpeg.exec([
      "-ss",
      String(input.startTime),
      "-i",
      inputName,
      "-t",
      String(duration),
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "28",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      outputName,
    ]);
  } catch {
    await ffmpeg.exec([
      "-ss",
      String(input.startTime),
      "-i",
      inputName,
      "-t",
      String(duration),
      "-c",
      "copy",
      outputName,
    ]);
  }

  const data = await ffmpeg.readFile(outputName);
  const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const outBlob = new Blob([copy.buffer], { type: "video/mp4" });

  try {
    await ffmpeg.deleteFile(inputName);
  } catch {
    /* ignore */
  }
  try {
    await ffmpeg.deleteFile(outputName);
  } catch {
    /* ignore */
  }

  input.onStage?.("uploading");
  const form = new FormData();
  form.append("file", outBlob, `${input.clipId}.mp4`);

  const uploadRes = await fetch(`/api/clips/${input.clipId}/upload-export`, {
    method: "POST",
    body: form,
  });
  const uploadData = await uploadRes.json();
  if (!uploadRes.ok) {
    throw new Error(uploadData.error || "Failed to upload exported clip.");
  }

  input.onStage?.("ready");
  return { clip: uploadData.clip, url: uploadData.url as string };
}
