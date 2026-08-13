import { NextRequest, NextResponse } from "next/server";
import { isConnected } from "@/lib/services/youtubeService";
import { fetchAndStoreComments } from "@/lib/services/youtubeCommentService";

export const maxDuration = 120;

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ error: "Missing video id" }, { status: 400 });
    }

    if (!(await isConnected())) {
      return NextResponse.json(
        {
          error:
            "Reconnect YouTube in Settings to fetch comments (comments require an updated Google permission).",
          code: "YOUTUBE_NOT_CONNECTED",
        },
        { status: 401 }
      );
    }

    const result = await fetchAndStoreComments(id);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch comments";
    const status = (err as Error & { status?: number }).status ?? 500;
    const code = (err as Error & { code?: string }).code;
    return NextResponse.json({ error: message, code }, { status });
  }
}
