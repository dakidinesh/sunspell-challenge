import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getEpisode, updateEpisode } from "@/lib/demo/store";
import {
  generateMarketingAssets,
  hasAssemblyAIKey,
  summarizeEpisode,
  transcribeMedia,
} from "@/lib/ai/provider";

export const maxDuration = 300;

const bodySchema = z.object({
  episodeId: z.string().min(1),
  title: z.string().min(1).optional(),
  mediaType: z.enum(["video", "audio", "show"]).optional(),
  fileName: z.string().min(1),
  mediaUrl: z.string().url(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Invalid request. Provide episodeId, fileName, and mediaUrl after R2 upload.",
        },
        { status: 400 }
      );
    }

    const { episodeId, fileName, mediaUrl } = parsed.data;
    const existing = await getEpisode(episodeId);
    if (!existing) {
      return NextResponse.json({ error: "Episode not found." }, { status: 404 });
    }

    const title = parsed.data.title?.trim() || existing.title;
    await updateEpisode(episodeId, {
      status: "processing",
      mediaUrl,
      title,
      fileName: fileName || existing.fileName,
    });

    const usedDemo = !hasAssemblyAIKey();
    const { transcript, durationSeconds, segments, chapters } =
      await transcribeMedia({
        title,
        fileName,
        audioUrl: mediaUrl,
      });

    const summary = await summarizeEpisode({
      title,
      transcript,
      isDemoTranscript: usedDemo,
    });

    const aiAssets = await generateMarketingAssets({
      title,
      transcript,
    });

    const ready = await updateEpisode(episodeId, {
      status: "ready",
      transcript,
      summary,
      durationSeconds,
      transcriptSegments: segments,
      chapters,
      description: summary.tldr,
      mediaUrl,
      aiAssets,
    });

    return NextResponse.json({ episode: ready });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error ? error.message : "Upload processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
