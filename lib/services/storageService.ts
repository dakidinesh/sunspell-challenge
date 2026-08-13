import { mkdir, mkdtemp, readFile, rm } from "fs/promises";
import os from "os";
import path from "path";
import {
  downloadMediaToFile,
  isR2Configured,
  uploadClipMedia,
} from "@/lib/storage/r2";

export { isR2Configured };

export async function downloadSourceVideo(
  mediaUrl: string,
  destPath: string
): Promise<void> {
  try {
    await downloadMediaToFile(mediaUrl, destPath);
  } catch (err) {
    throw new Error(
      `Failed to download source video: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

export async function uploadExportedClip(input: {
  episodeId: string;
  clipId: string;
  filePath: string;
}): Promise<string> {
  if (!isR2Configured()) {
    throw new Error(
      "Cloudflare R2 is not configured. Export requires R2 for clip uploads."
    );
  }
  const body = await readFile(input.filePath);
  const { mediaUrl } = await uploadClipMedia({
    episodeId: input.episodeId,
    clipId: input.clipId,
    body,
  });
  return mediaUrl;
}

export async function createTempWorkDir(prefix = "podcastos-clip-") {
  await mkdir(path.join(os.tmpdir(), "podcastos"), { recursive: true });
  return mkdtemp(path.join(os.tmpdir(), "podcastos", prefix));
}

export async function cleanupTempDir(dir: string | null | undefined) {
  if (!dir) return;
  try {
    await rm(dir, { recursive: true, force: true });
  } catch {
    // best-effort
  }
}
