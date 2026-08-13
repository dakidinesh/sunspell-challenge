import { NextResponse } from "next/server";
import { updateThumbnailConcept } from "@/lib/services/thumbnailConceptService";
import { updateConceptBodySchema } from "@/lib/thumbnails/schemas";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const body = await req.json();
    const parsed = updateConceptBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid body" },
        { status: 400 }
      );
    }
    const concept = await updateThumbnailConcept(id, parsed.data);
    return NextResponse.json({ concept });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Update failed";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
