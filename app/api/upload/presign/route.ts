import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createUploadingEpisode } from "@/lib/demo/store";
import { getDatabaseUrlMeta } from "@/lib/db";
import {
  createEpisodeUploadTarget,
  isR2Configured,
} from "@/lib/storage/r2";

const bodySchema = z.object({
  title: z.string().min(1).optional(),
  mediaType: z.enum(["video", "audio", "show"]).default("video"),
  fileName: z.string().min(1),
  contentType: z.string().min(1).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        {
          error:
            "Cloudflare R2 is not configured. Set CF_ACCOUNT_ID and CF_R2_* env vars for large uploads on Vercel.",
          code: "R2_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request. Provide fileName and mediaType." },
        { status: 400 }
      );
    }

    const { mediaType, fileName } = parsed.data;
    const title =
      parsed.data.title?.trim() ||
      fileName.replace(/\.[^.]+$/, "") ||
      "Untitled episode";
    const contentType = parsed.data.contentType || "application/octet-stream";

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
        location: "api/upload/presign:before-episode",
        message: "Presign about to create episode",
        data: { meta: getDatabaseUrlMeta(), vercel: Boolean(process.env.VERCEL) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    const episode = await createUploadingEpisode({
      title,
      mediaType,
      fileName,
    });

    const target = await createEpisodeUploadTarget({
      episodeId: episode.id,
      fileName,
      contentType,
    });

    return NextResponse.json({
      episodeId: episode.id,
      uploadUrl: target.uploadUrl,
      mediaUrl: target.mediaUrl,
      key: target.key,
      title,
      mediaType,
      fileName,
    });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error ? error.message : "Failed to prepare upload";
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
        location: "api/upload/presign:catch",
        message: "Presign failed",
        data: {
          error: message.slice(0, 400),
          meta: getDatabaseUrlMeta(),
          unreachableDirect:
            /Can't reach database server at db\./i.test(message),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    return NextResponse.json(
      {
        error: message,
        code: /Can't reach database server/i.test(message)
          ? "DB_UNREACHABLE"
          : "PRESIGN_FAILED",
        hint: /Can't reach database server/i.test(message)
          ? "DATABASE_URL host is wrong or unreachable. On Vercel use Supabase Connection pooling → Transaction URI: host aws-0-<region>.pooler.supabase.com port 6543 (copy from the dashboard). Do not invent db.<ref>.pooler.supabase.co — that hostname does not exist."
          : undefined,
      },
      { status: 500 }
    );
  }
}
