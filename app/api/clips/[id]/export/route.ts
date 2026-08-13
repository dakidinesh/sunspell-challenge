import { NextResponse } from "next/server";
import { getClip, getEpisode, updateClip } from "@/lib/demo/store";
import { exportClipVideo } from "@/lib/services/ffmpegService";
import type { ClipExportStatus } from "@/types";

export const maxDuration = 300;

async function syncClipStatus(
  id: string,
  patch: {
    exportStatus?: ClipExportStatus;
    exportedVideoUrl?: string | null;
    exportError?: string | null;
  }
) {
  return updateClip(id, patch);
}

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const clip = await getClip(id);
  if (!clip) {
    return NextResponse.json({ error: "Clip not found." }, { status: 404 });
  }

  const episode = await getEpisode(clip.episodeId);
  if (!episode) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }
  if (!episode.mediaUrl) {
    return NextResponse.json(
      {
        error:
          "This episode has no media URL. Re-upload with Cloudflare R2 configured to export video clips.",
      },
      { status: 422 }
    );
  }
  if (episode.mediaType !== "video") {
    return NextResponse.json(
      { error: "Export is only available for video episodes." },
      { status: 422 }
    );
  }
  if (!(clip.endTime > clip.startTime)) {
    return NextResponse.json(
      { error: "Invalid clip timestamps." },
      { status: 400 }
    );
  }

  try {
    // #region agent log
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "export-debug",
        hypothesisId: "F",
        location: "api/clips/[id]/export/route.ts:POST",
        message: "Export started",
        data: {
          clipId: id,
          episodeId: episode.id,
          hasMediaUrl: Boolean(episode.mediaUrl),
          mediaType: episode.mediaType,
          startTime: clip.startTime,
          endTime: clip.endTime,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    await syncClipStatus(id, {
      exportStatus: "queued",
      exportError: null,
    });

    const { exportedVideoUrl } = await exportClipVideo({
      mediaUrl: episode.mediaUrl,
      episodeId: episode.id,
      clipId: clip.id,
      startTime: clip.startTime,
      endTime: clip.endTime,
      onStage: async (stage) => {
        // #region agent log
        fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "0936d9",
          },
          body: JSON.stringify({
            sessionId: "0936d9",
            runId: "export-debug",
            hypothesisId: "G",
            location: "api/clips/[id]/export/route.ts:onStage",
            message: "Export stage",
            data: { clipId: id, stage },
            timestamp: Date.now(),
          }),
        }).catch(() => {});
        // #endregion
        await syncClipStatus(id, { exportStatus: stage });
      },
    });

    const updated = await syncClipStatus(id, {
      exportStatus: "ready",
      exportedVideoUrl,
      exportError: null,
    });

    // #region agent log
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "export-debug",
        hypothesisId: "H",
        location: "api/clips/[id]/export/route.ts:success",
        message: "Export succeeded",
        data: { clipId: id, hasUrl: Boolean(exportedVideoUrl) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    return NextResponse.json({ clip: updated, url: exportedVideoUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export failed.";
    // #region agent log
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "export-debug",
        hypothesisId: "F",
        location: "api/clips/[id]/export/route.ts:error",
        message: "Export failed",
        data: { clipId: id, errorMessage: message.slice(0, 400) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    const updated = await syncClipStatus(id, {
      exportStatus: "failed",
      exportError: message,
    });
    return NextResponse.json(
      { error: message, clip: updated },
      { status: 502 }
    );
  }
}
