import { NextResponse } from "next/server";
import { generateThumbnailConcepts } from "@/lib/services/thumbnailConceptService";

export const maxDuration = 120;

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const concepts = await generateThumbnailConcepts({
      sourceType: "clip",
      clipId: id,
    });
    return NextResponse.json({ concepts });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Concept generation failed";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
