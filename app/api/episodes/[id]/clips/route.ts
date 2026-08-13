import { NextResponse } from "next/server";
import { getEpisode, listClipsByEpisode } from "@/lib/demo/store";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const episode = await getEpisode(id);
  if (!episode) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }
  const clips = await listClipsByEpisode(id);
  return NextResponse.json({ clips });
}
