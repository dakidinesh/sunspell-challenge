import { NextResponse } from "next/server";
import { listThumbnailImages } from "@/lib/services/thumbnailGenerationService";
import { generateConceptsBodySchema } from "@/lib/thumbnails/schemas";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = generateConceptsBodySchema.safeParse({
    sourceType: searchParams.get("sourceType"),
    episodeId: searchParams.get("episodeId") ?? undefined,
    clipId: searchParams.get("clipId") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid query" },
      { status: 400 }
    );
  }
  try {
    const images = await listThumbnailImages(parsed.data);
    return NextResponse.json({ images });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list images";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
