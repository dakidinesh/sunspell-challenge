import { NextResponse } from "next/server";
import { createUploadingEpisode, updateEpisode } from "@/lib/demo/store";
import {
  generateMarketingAssets,
  hasAssemblyAIKey,
  summarizeEpisode,
  transcribeMedia,
} from "@/lib/ai/provider";
import { isR2Configured, uploadEpisodeMedia } from "@/lib/storage/r2";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const title = String(form.get("title") || "Untitled episode");
    const mediaType = String(form.get("mediaType") || "video") as
      | "video"
      | "audio"
      | "show";

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Choose a video or audio file to upload." },
        { status: 400 }
      );
    }

    const fileName = file.name;
    const episode = await createUploadingEpisode({ title, mediaType, fileName });
    await updateEpisode(episode.id, { status: "processing" });

    let mediaUrl: string | null = null;
    if (isR2Configured()) {
      const uploaded = await uploadEpisodeMedia({
        file,
        episodeId: episode.id,
        fileName,
      });
      mediaUrl = uploaded.mediaUrl;
      await updateEpisode(episode.id, { mediaUrl });
    }

    const usedDemo = !hasAssemblyAIKey();
    const { transcript, durationSeconds, segments, chapters } = await transcribeMedia({
      title,
      fileName,
      file,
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

    const ready = await updateEpisode(episode.id, {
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
