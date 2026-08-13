import { NextResponse } from "next/server";
import { listUploadedYoutubeVideos } from "@/lib/services/youtubeCommentService";

export async function GET() {
  try {
    const videos = await listUploadedYoutubeVideos();
    return NextResponse.json({ videos });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to list YouTube videos";
    const status = (err as Error & { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
