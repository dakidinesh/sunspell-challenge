import { NextResponse } from "next/server";
import { generateViralClips } from "@/lib/services/viralClipService";

export const maxDuration = 120;

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  try {
    const clips = await generateViralClips(id);
    return NextResponse.json({ clips });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to generate clips.";
    const status =
      err && typeof err === "object" && "status" in err
        ? Number((err as { status: number }).status)
        : 500;
    return NextResponse.json({ error: message }, { status: status || 500 });
  }
}
