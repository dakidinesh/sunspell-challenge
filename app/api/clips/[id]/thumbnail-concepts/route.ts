import { NextResponse } from "next/server";
import { listThumbnailConcepts } from "@/lib/services/thumbnailConceptService";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const concepts = await listThumbnailConcepts({
    sourceType: "clip",
    clipId: id,
  });
  return NextResponse.json({ concepts });
}
