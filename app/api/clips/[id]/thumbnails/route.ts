import { NextResponse } from "next/server";
import { listThumbnailImages } from "@/lib/services/thumbnailGenerationService";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const images = await listThumbnailImages({
    sourceType: "clip",
    clipId: id,
  });
  return NextResponse.json({ images });
}
