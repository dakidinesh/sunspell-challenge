import { spawn } from "child_process";
import path from "path";
import {
  cleanupTempDir,
  createTempWorkDir,
  downloadSourceVideo,
  uploadExportedClip,
} from "@/lib/services/storageService";
import { isR2Configured } from "@/lib/storage/r2";

export function isFfmpegAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn("ffmpeg", ["-version"]);
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", (err) => {
      reject(
        new Error(
          `FFmpeg failed to start. Is ffmpeg installed on PATH? ${err.message}`
        )
      );
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else {
        reject(
          new Error(
            `FFmpeg exited with code ${code}. ${stderr.slice(-800) || "Unknown error"}`
          )
        );
      }
    });
  });
}

/**
 * Accurate horizontal (original aspect) time cut — re-encode for reliable boundaries.
 */
export async function cutHorizontalClip(input: {
  sourcePath: string;
  outputPath: string;
  startTime: number;
  endTime: number;
}): Promise<void> {
  if (!(input.endTime > input.startTime)) {
    throw new Error("Invalid clip timestamps: endTime must be greater than startTime.");
  }
  const duration = input.endTime - input.startTime;
  await runFfmpeg([
    "-y",
    "-ss",
    String(input.startTime),
    "-i",
    input.sourcePath,
    "-t",
    String(duration),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    input.outputPath,
  ]);
}

export type ExportStage =
  | "downloading"
  | "processing"
  | "uploading"
  | "ready";

/**
 * Full export pipeline: download → FFmpeg cut → R2 upload → cleanup.
 */
export async function exportClipVideo(input: {
  mediaUrl: string;
  episodeId: string;
  clipId: string;
  startTime: number;
  endTime: number;
  onStage?: (stage: ExportStage) => void | Promise<void>;
}): Promise<{ exportedVideoUrl: string }> {
  if (!isR2Configured()) {
    throw new Error(
      "Export requires Cloudflare R2. Configure R2 env vars to upload cut clips."
    );
  }

  const available = await isFfmpegAvailable();
  if (!available) {
    throw new Error(
      "FFmpeg is not available on this host. Install ffmpeg or deploy on a Node host with FFmpeg (e.g. Railway, Docker)."
    );
  }

  let workDir: string | null = null;
  try {
    workDir = await createTempWorkDir(`clip-${input.clipId}-`);
    const sourcePath = path.join(workDir, "source.mp4");
    const outputPath = path.join(workDir, "clip.mp4");

    await input.onStage?.("downloading");
    await downloadSourceVideo(input.mediaUrl, sourcePath);

    await input.onStage?.("processing");
    await cutHorizontalClip({
      sourcePath,
      outputPath,
      startTime: input.startTime,
      endTime: input.endTime,
    });

    await input.onStage?.("uploading");
    const exportedVideoUrl = await uploadExportedClip({
      episodeId: input.episodeId,
      clipId: input.clipId,
      filePath: outputPath,
    });

    await input.onStage?.("ready");
    return { exportedVideoUrl };
  } finally {
    await cleanupTempDir(workDir);
  }
}
