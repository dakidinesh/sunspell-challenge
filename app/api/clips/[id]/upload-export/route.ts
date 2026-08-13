import { NextResponse } from "next/server";
import {
  getClip,
  getEpisode,
  listAllClipIds,
  listClipsByEpisode,
  updateClip,
} from "@/lib/demo/store";
import { isR2Configured, uploadClipMedia } from "@/lib/storage/r2";

export const maxDuration = 120;

/**
 * Accept a browser-cut MP4 (FFmpeg.wasm) and store it on R2.
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const clip = await getClip(id);
  // #region agent log
  fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "0936d9",
    },
    body: JSON.stringify({
      sessionId: "0936d9",
      runId: "pre-fix",
      hypothesisId: "A",
      location: "upload-export/route.ts:POST",
      message: "upload-export lookup",
      data: {
        id,
        found: Boolean(clip),
        clipCount: clip
          ? (await listClipsByEpisode(clip.episodeId)).length
          : 0,
        storeClipIds: await listAllClipIds(),
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
  if (!clip) {
    return NextResponse.json(
      {
        error:
          "Clip not found on the server (memory was reset after a restart). Click Generate AI Clips again, then Export.",
      },
      { status: 404 }
    );
  }

  const episode = await getEpisode(clip.episodeId);
  if (!episode) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Cloudflare R2 is not configured. Export upload requires R2.",
      },
      { status: 503 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data with a file." },
      { status: 400 }
    );
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "Missing file field." },
      { status: 400 }
    );
  }

  try {
    await updateClip(id, { exportStatus: "uploading", exportError: null });
    const body = Buffer.from(await (file as Blob).arrayBuffer());
    if (body.length < 100) {
      return NextResponse.json(
        { error: "Uploaded clip file is empty or invalid." },
        { status: 400 }
      );
    }

    const { mediaUrl } = await uploadClipMedia({
      episodeId: episode.id,
      clipId: clip.id,
      body,
    });

    const updated = await updateClip(id, {
      exportStatus: "ready",
      exportedVideoUrl: mediaUrl,
      exportError: null,
    });

    return NextResponse.json({ clip: updated, url: mediaUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    const updated = await updateClip(id, {
      exportStatus: "failed",
      exportError: message,
    });
    return NextResponse.json(
      { error: message, clip: updated },
      { status: 502 }
    );
  }
}
