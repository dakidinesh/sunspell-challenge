import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getDefaultPrivacy,
  isConnected,
  uploadClipVideo,
} from "@/lib/services/youtubeService";

const bodySchema = z.object({
  clipId: z.string().min(1),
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
        { error: "Invalid request. Provide clipId and privacyStatus." },
        { status: 400 }
      );
    }

    const privacyStatus =
      parsed.data.privacyStatus || getDefaultPrivacy();

    if (!(await isConnected())) {
      return NextResponse.json(
        {
          error: "YouTube is not connected.",
          code: "YOUTUBE_NOT_CONNECTED",
        },
        { status: 401 }
      );
    }

    const clip = await uploadClipVideo({
      clipId: parsed.data.clipId,
      privacyStatus,
    });

    return NextResponse.json({
      youtubeVideoId: clip.youtubeVideoId,
      youtubeUrl: clip.youtubeUrl,
      clip,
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
