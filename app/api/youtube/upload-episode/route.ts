import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getDefaultPrivacy,
  isConnected,
  uploadEpisodeVideo,
} from "@/lib/services/youtubeService";

const bodySchema = z.object({
  episodeId: z.string().min(1),
  privacyStatus: z
    .enum(["private", "unlisted", "public"])
    .optional()
    .default("private"),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request. Provide episodeId and privacyStatus." },
        { status: 400 }
      );
    }

    const privacyStatus = parsed.data.privacyStatus || getDefaultPrivacy();

    if (!(await isConnected())) {
      return NextResponse.json(
        {
          error: "YouTube is not connected.",
          code: "YOUTUBE_NOT_CONNECTED",
        },
        { status: 401 }
      );
    }

    const episode = await uploadEpisodeVideo({
      episodeId: parsed.data.episodeId,
      privacyStatus,
    });

    return NextResponse.json({
      youtubeVideoId: episode.youtubeVideoId,
      youtubeUrl: episode.youtubeUrl,
      episode,
    });
  } catch (err) {
    const code = (err as Error & { code?: string }).code;
    const message =
      err instanceof Error ? err.message : "YouTube upload failed.";
    const status =
      code === "YOUTUBE_NOT_CONNECTED" || code === "YOUTUBE_TOKEN_EXPIRED"
        ? 401
        : 500;
    return NextResponse.json(
      { error: message, code: code ?? "YOUTUBE_UPLOAD_FAILED" },
      { status }
    );
  }
}
