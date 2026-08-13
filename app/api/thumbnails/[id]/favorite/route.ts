import { NextResponse } from "next/server";
import { toggleThumbnailFavorite } from "@/lib/services/thumbnailGenerationService";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const image = await toggleThumbnailFavorite(id);
    if (!image) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ image });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Favorite toggle failed";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
