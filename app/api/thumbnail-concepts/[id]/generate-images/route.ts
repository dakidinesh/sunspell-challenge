import { NextResponse } from "next/server";
import { generateThumbnailImages } from "@/lib/services/thumbnailGenerationService";

export const maxDuration = 300;

function statusForError(err: unknown): number {
  const status = (err as { status?: number })?.status;
  if (status === 404) return 404;
  if (status === 503) return 503;
  if (status === 422) return 422;
  // Upstream OpenAI / provider failures
  if (status === 400 || status === 401 || status === 402 || status === 429) {
    return 502;
  }
  if (status === 502) return 502;
  return 500;
}

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const images = await generateThumbnailImages(id);
    return NextResponse.json({ images });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Image generation failed";
    console.error("[generate-images]", message, err);
    return NextResponse.json(
      { error: message },
      { status: statusForError(err) }
    );
  }
}
