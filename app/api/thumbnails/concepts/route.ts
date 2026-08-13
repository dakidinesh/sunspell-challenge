import { NextResponse } from "next/server";
import {
  generateThumbnailConcepts,
  listThumbnailConcepts,
} from "@/lib/services/thumbnailConceptService";
import { generateConceptsBodySchema } from "@/lib/thumbnails/schemas";

export const maxDuration = 120;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sourceType = searchParams.get("sourceType");
  const episodeId = searchParams.get("episodeId") ?? undefined;
  const clipId = searchParams.get("clipId") ?? undefined;

  const parsed = generateConceptsBodySchema.safeParse({
    sourceType,
    episodeId,
    clipId,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid query" },
      { status: 400 }
    );
  }

  try {
    const concepts = await listThumbnailConcepts(parsed.data);
    return NextResponse.json({ concepts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list concepts";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = generateConceptsBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid body" },
        { status: 400 }
      );
    }
    const concepts = await generateThumbnailConcepts(parsed.data);
    return NextResponse.json({ concepts });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Concept generation failed";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
