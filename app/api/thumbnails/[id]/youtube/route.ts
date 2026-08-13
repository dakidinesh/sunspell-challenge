import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db";
import { getClip, getEpisode } from "@/lib/demo/store";
import { uploadYoutubeThumbnail } from "@/lib/services/youtubeService";

export const maxDuration = 120;

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as { youtubeVideoId?: string };
    const prisma = getPrisma();
    if (!prisma) {
      return NextResponse.json(
        { error: "Database required" },
        { status: 503 }
      );
    }
    const image = await prisma.thumbnailImage.findUnique({
      where: { id },
      include: { concept: true },
    });
    if (!image) {
      return NextResponse.json({ error: "Thumbnail not found" }, { status: 404 });
    }

    let youtubeVideoId = body.youtubeVideoId ?? null;
    if (!youtubeVideoId) {
      const c = image.concept;
      if (c.sourceType === "clip" && c.clipId) {
        youtubeVideoId = (await getClip(c.clipId))?.youtubeVideoId ?? null;
      } else if (c.episodeId) {
        youtubeVideoId =
          (await getEpisode(c.episodeId))?.youtubeVideoId ?? null;
      }
    }
    if (!youtubeVideoId) {
      return NextResponse.json(
        {
          error:
            "Upload the episode or clip to YouTube first, then set this thumbnail.",
        },
        { status: 422 }
      );
    }

    await uploadYoutubeThumbnail({
      youtubeVideoId,
      imageUrl: image.imageUrl,
    });
    return NextResponse.json({ ok: true, youtubeVideoId });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "YouTube thumbnail upload failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
