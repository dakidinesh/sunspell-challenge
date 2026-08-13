import { NextResponse } from "next/server";
import { getEpisode, listExportedClips } from "@/lib/demo/store";

export async function GET() {
  const exported = await listExportedClips();
  const clips = await Promise.all(
    exported.map(async (clip) => ({
      ...clip,
      episodeTitle:
        (await getEpisode(clip.episodeId))?.title ?? "Unknown episode",
    }))
  );
  return NextResponse.json({ clips });
}
