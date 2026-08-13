import OpenAI from "openai";
import { AssemblyAI } from "assemblyai";
import { z } from "zod";
import type {
  AiAssetType,
  EpisodeChapter,
  EpisodeSummary,
  StrategistReport,
  TranscriptSegment,
} from "@/types";
import {
  buildDemoSegments,
  buildDemoSummary,
  getDemoTranscript,
  isDemoMode,
} from "@/lib/demo/store";
import { demoStrategist } from "@/lib/demo/data";

export function hasAssemblyAIKey() {
  return Boolean(
    process.env.ASSEMBLYAI_API_KEY && process.env.ASSEMBLYAI_API_KEY !== ""
  );
}

export async function transcribeMedia(input: {
  title: string;
  fileName?: string;
  file?: File | Blob | null;
  audioUrl?: string | null;
}): Promise<{
  transcript: string;
  durationSeconds: number;
  segments: TranscriptSegment[];
  chapters: EpisodeChapter[];
}> {
  if (!input.file && !input.audioUrl) {
    throw new Error("A video or audio file is required for transcription.");
  }

  if (!hasAssemblyAIKey()) {
    await delay(1200);
    const transcript = getDemoTranscript();
    const segments = buildDemoSegments();
    return {
      transcript,
      durationSeconds: 1240,
      segments,
      chapters: chaptersFromSegments(segments, 1240),
    };
  }

  const client = new AssemblyAI({
    apiKey: process.env.ASSEMBLYAI_API_KEY!,
  });

  const params = { auto_chapters: true as const };

  let result;
  try {
    const audio =
      input.audioUrl ||
      Buffer.from(await input.file!.arrayBuffer());
    result = await client.transcripts.transcribe({ audio, ...params });
  } catch (err) {
    if (input.audioUrl && input.file) {
      result = await client.transcripts.transcribe({
        audio: Buffer.from(await input.file.arrayBuffer()),
        ...params,
      });
    } else {
      throw err;
    }
  }

  if (result.status === "error") {
    if (input.audioUrl && input.file) {
      result = await client.transcripts.transcribe({
        audio: Buffer.from(await input.file.arrayBuffer()),
        ...params,
      });
    }
    if (result.status === "error") {
      throw new Error(result.error || "AssemblyAI transcription failed.");
    }
  }

  const transcript = (result.text || "").trim();
  if (!transcript) {
    throw new Error("AssemblyAI returned an empty transcript.");
  }

  const durationSeconds = Math.max(
    1,
    Math.round(
      typeof result.audio_duration === "number"
        ? result.audio_duration
        : Math.max(60, transcript.split(/\s+/).length / 2.5)
    )
  );

  const segments = mapAssemblySegments(result, transcript, durationSeconds);
  const chapters =
    mapAssemblyChapters(result) ?? chaptersFromSegments(segments, durationSeconds);

  return { transcript, durationSeconds, segments, chapters };
}

function mapAssemblyChapters(result: {
  chapters?: Array<{
    start: number;
    end: number;
    headline?: string | null;
    gist?: string | null;
    summary?: string | null;
  }> | null;
}): EpisodeChapter[] | null {
  if (!result.chapters || result.chapters.length === 0) return null;
  return result.chapters.map((c) => ({
    start: Math.round(c.start / 1000),
    end: Math.round(c.end / 1000),
    title: (c.headline || c.gist || "Chapter").trim(),
    summary: c.summary?.trim() || undefined,
  }));
}

function chaptersFromSegments(
  segments: TranscriptSegment[],
  durationSeconds: number,
  windowSeconds = 150
): EpisodeChapter[] {
  if (segments.length === 0) {
    return [
      {
        start: 0,
        end: durationSeconds,
        title: "Full episode",
      },
    ];
  }

  const chapters: EpisodeChapter[] = [];
  let bucket: TranscriptSegment[] = [];
  let bucketStart = segments[0].start;

  const flush = () => {
    if (bucket.length === 0) return;
    const text = bucket.map((s) => s.text).join(" ").trim();
    const words = text.split(/\s+/).filter(Boolean).slice(0, 8).join(" ");
    chapters.push({
      start: bucketStart,
      end: bucket[bucket.length - 1].end,
      title: words || "Chapter",
      summary: text.length > 180 ? `${text.slice(0, 177)}…` : text,
    });
    bucket = [];
  };

  for (const seg of segments) {
    if (bucket.length === 0) bucketStart = seg.start;
    bucket.push(seg);
    if (seg.end - bucketStart >= windowSeconds) flush();
  }
  flush();

  return chapters;
}

function mapAssemblySegments(
  result: {
    utterances?: Array<{ start: number; end: number; text: string }> | null;
    words?: Array<{ start: number; end: number; text: string }> | null;
  },
  transcript: string,
  durationSeconds: number
): TranscriptSegment[] {
  if (result.utterances && result.utterances.length > 0) {
    return result.utterances.map((u) => ({
      start: Math.round(u.start / 1000),
      end: Math.round(u.end / 1000),
      text: u.text.trim(),
    }));
  }

  if (result.words && result.words.length > 0) {
    const chunkSize = 12;
    const segments: TranscriptSegment[] = [];
    for (let i = 0; i < result.words.length; i += chunkSize) {
      const slice = result.words.slice(i, i + chunkSize);
      segments.push({
        start: Math.round(slice[0].start / 1000),
        end: Math.round(slice[slice.length - 1].end / 1000),
        text: slice.map((w) => w.text).join(" ").trim(),
      });
    }
    return segments;
  }

  return segmentsFromTranscript(transcript, durationSeconds);
}

function segmentsFromTranscript(
  transcript: string,
  durationSeconds: number
): TranscriptSegment[] {
  const chunks = transcript
    .split(/(?<=[.!?])\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (chunks.length === 0) {
    return [{ start: 0, end: durationSeconds, text: transcript }];
  }
  const slice = durationSeconds / chunks.length;
  return chunks.map((text, i) => ({
    start: Math.round(i * slice),
    end: Math.round(Math.min(durationSeconds, (i + 1) * slice)),
    text,
  }));
}

function summarizeFromTranscript(
  title: string,
  transcript: string
): EpisodeSummary {
  const sentences = transcript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const tldr =
    sentences.slice(0, 2).join(" ") ||
    buildDemoSummary(title).tldr;

  const keyPoints =
    sentences.slice(2, 6).length > 0
      ? sentences.slice(2, 6).map((s) => (s.length > 140 ? `${s.slice(0, 137)}…` : s))
      : buildDemoSummary(title).keyPoints;

  const stop = new Set([
    "the",
    "and",
    "that",
    "this",
    "with",
    "from",
    "your",
    "have",
    "what",
    "when",
    "were",
    "they",
    "them",
    "for",
    "you",
    "are",
    "but",
    "not",
    "can",
    "our",
    "into",
    "about",
  ]);
  const counts = new Map<string, number>();
  for (const word of transcript.toLowerCase().match(/[a-z]{4,}/g) ?? []) {
    if (stop.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const topics = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w);

  return {
    tldr,
    keyPoints,
    topics: topics.length ? topics : buildDemoSummary(title).topics,
  };
}

export async function summarizeEpisode(input: {
  title: string;
  transcript: string;
  isDemoTranscript?: boolean;
}): Promise<EpisodeSummary> {
  if (input.isDemoTranscript || !hasAssemblyAIKey()) {
    await delay(600);
    return buildDemoSummary(input.title);
  }
  await delay(200);
  return summarizeFromTranscript(input.title, input.transcript);
}

export async function generateAiAsset(input: {
  type: string;
  title: string;
  transcript?: string | null;
}): Promise<string> {
  if (isDemoMode()) {
    await delay(800);
    return demoAsset(input.type, input.title);
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const label = input.type.replaceAll("_", " ");

  const systemPrompt =
    input.type === "titles"
      ? `You are PodcastOS AI writing episode title options.

Rules:
- Return ONLY a numbered list of 8–10 title options (1. … 2. …).
- Each line is one title — no intro, outro, headings, or explanations.
- Titles must be specific to this episode’s ideas (from the transcript), not generic templates.
- Mix styles: curiosity, benefit, contrarian, how-to, and quotable.
- Keep each title under ~70 characters when possible.
- No hashtags, no emoji, no placeholders.`
      : `You are PodcastOS AI. Generate ${label} for a podcast episode.

Rules:
- Output clean markdown only (headings, short paragraphs, bullet lists).
- Be specific and publish-ready using the transcript.
- Do NOT use placeholder brackets like [Insert Date], [insert handles], or TODO.
- Do NOT add boilerplate like "End of Show Notes", fake platform lists, or filler CTAs.
- Keep it concise — prefer substance over length.
- Never invent unrelated product URLs.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: `Episode: ${input.title}\n\nTranscript excerpt:\n${(input.transcript ?? "").slice(0, 8000)}`,
      },
    ],
  });

  return (
    completion.choices[0]?.message?.content ??
    demoAsset(input.type, input.title)
  );
}

export const MARKETING_ASSET_TYPES: AiAssetType[] = [
  "show_notes",
  "titles",
  "descriptions",
  "seo_keywords",
  "blog_post",
  "twitter_thread",
  "linkedin_post",
  "newsletter",
  "youtube_description",
  "hashtags",
];

export async function generateMarketingAssets(input: {
  title: string;
  transcript?: string | null;
}): Promise<Partial<Record<AiAssetType, string>>> {
  const entries = await Promise.all(
    MARKETING_ASSET_TYPES.map(async (type) => {
      try {
        const content = await generateAiAsset({
          type,
          title: input.title,
          transcript: input.transcript,
        });
        return [type, content] as const;
      } catch {
        return null;
      }
    })
  );

  const assets: Partial<Record<AiAssetType, string>> = {};
  for (const entry of entries) {
    if (entry) assets[entry[0]] = entry[1];
  }
  return assets;
}

const strategistSchema = z.object({
  audienceSummary: z.string().min(1),
  contentScore: z.number().min(0).max(100),
  viralityScore: z.number().min(0).max(100),
  topQuotes: z.array(z.string()).min(1).max(8),
  suggestedThumbnails: z
    .array(
      z.object({
        title: z.string(),
        concept: z.string(),
      })
    )
    .min(1)
    .max(6),
  suggestedTitles: z.array(z.string()).min(1).max(8),
  bestPublishingTime: z.string().min(1),
  platformRecommendations: z
    .array(
      z.object({
        platform: z.string(),
        reason: z.string(),
        priority: z.enum(["high", "medium", "low"]),
      })
    )
    .min(1)
    .max(6),
  contentImprovements: z.array(z.string()).min(1).max(8),
  potentialSponsors: z
    .array(
      z.object({
        name: z.string(),
        fit: z.string(),
      })
    )
    .min(1)
    .max(6),
  futureEpisodeIdeas: z.array(z.string()).min(1).max(8),
  trendAnalysis: z.string().min(1),
});

function clampScore(n: number) {
  const scaled = n > 0 && n <= 10 ? n * 10 : n;
  return Math.round(Math.min(100, Math.max(0, scaled)));
}

function demoStrategistForEpisode(
  episodeId: string,
  title: string
): StrategistReport {
  return {
    ...demoStrategist,
    episodeId,
    audienceSummary: `Listeners discovering “${title}” — curious, share-driven audiences who respond to sharp hooks and clear takeaways.`,
    suggestedTitles: [
      `${title}: the moment that sticks`,
      `What “${title}” gets right about attention`,
      `A practical cut from ${title}`,
    ],
    trendAnalysis: `Episodes like “${title}” perform when the cold open is tight and quotable lines ship within 24 hours as short clips.`,
  };
}

export async function generateStrategistReport(input: {
  episodeId: string;
  title: string;
  transcript?: string | null;
  summary?: EpisodeSummary | null;
}): Promise<StrategistReport> {
  const fallback = demoStrategistForEpisode(input.episodeId, input.title);

  if (isDemoMode()) {
    await delay(900);
    return fallback;
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const summaryBlock = input.summary
      ? `Summary TL;DR: ${input.summary.tldr}\nKey points: ${(input.summary.keyPoints ?? []).join("; ")}\nTopics: ${(input.summary.topics ?? []).join(", ")}`
      : "";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are PodcastOS AI Content Strategist. Analyze one podcast episode and return JSON only with this shape:
{
  "audienceSummary": string,
  "contentScore": number 0-100,
  "viralityScore": number 0-100,
  "topQuotes": string[],
  "suggestedThumbnails": [{ "title": string, "concept": string }],
  "suggestedTitles": string[],
  "bestPublishingTime": string,
  "platformRecommendations": [{ "platform": string, "reason": string, "priority": "high"|"medium"|"low" }],
  "contentImprovements": string[],
  "potentialSponsors": [{ "name": string, "fit": string }],
  "futureEpisodeIdeas": string[],
  "trendAnalysis": string
}
Base every field on the episode transcript. Do not invent unrelated fundraising/SaaS narratives unless the transcript is about that. Quotes must come from the transcript.`,
        },
        {
          role: "user",
          content: `Episode title: ${input.title}
${summaryBlock}

Transcript excerpt:
${(input.transcript ?? "").slice(0, 12000)}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = strategistSchema.parse(JSON.parse(raw));
    return {
      episodeId: input.episodeId,
      audienceSummary: parsed.audienceSummary,
      contentScore: clampScore(parsed.contentScore),
      viralityScore: clampScore(parsed.viralityScore),
      topQuotes: parsed.topQuotes,
      suggestedThumbnails: parsed.suggestedThumbnails,
      suggestedTitles: parsed.suggestedTitles,
      bestPublishingTime: parsed.bestPublishingTime,
      platformRecommendations: parsed.platformRecommendations,
      contentImprovements: parsed.contentImprovements,
      potentialSponsors: parsed.potentialSponsors,
      futureEpisodeIdeas: parsed.futureEpisodeIdeas,
      trendAnalysis: parsed.trendAnalysis,
    };
  } catch {
    return fallback;
  }
}

function demoAsset(type: string, title: string) {
  const map: Record<string, string> = {
    chapters: `00:00 — Cold open\n01:12 — Why this episode matters\n04:45 — Core framework\n09:20 — Examples from ${title}\n14:05 — Action checklist\n18:40 — Close`,
    show_notes: `## Summary\n\nIn **${title}**, we break down a practical system creators can use immediately.\n\n## Key takeaways\n\n- Upload once, distribute everywhere\n- Treat the transcript as the source of truth\n- Ship one short post within 24 hours\n\n## Notable quote\n\n> Upload is the start of a content system — not the finish line.`,
    titles: `1. Stop publishing blind — build a system after every upload
2. The transcript is your unfair advantage
3. Why your best episode still underperformed
4. From recording to distribution in one afternoon
5. What top podcast teams do in the first 24 hours
6. Cold opens that earn the next click
7. Show notes that sell the listen, not summarize it
8. AI that edits your workflow — not your voice
9. Retention beats reach (and how to aim for it)
10. The quiet habit behind consistent growth`,
    descriptions: `${title} — a clear, tactical episode for podcast creators who want better distribution, sharper storytelling, and AI workflows that don't sound generic.`,
    seo_keywords: `podcast workflow, AI transcription, show notes, video podcast, ${title.toLowerCase()}, content strategy, creator tools`,
    blog_post: `# ${title}\n\nMost creators treat publishing as a finish line. The best teams treat it as a feedback loop.\n\n## The idea\n\nOnce an episode is transcribed, every downstream asset becomes cheaper — notes, clips, threads, and strategy.\n\n## Try this week\n\n1. Upload one episode\n2. Review the auto-summary\n3. Ship one LinkedIn post from a top quote`,
    twitter_thread: `1/ ${title}\n\nMost podcast teams waste hours after recording. Here's the workflow we use instead:\n\n2/ Transcribe immediately.\n3/ Summarize for the team, not just the audience.\n4/ Generate platform-native posts from the same source of truth.\n5/ Measure what returned listeners actually finish.`,
    linkedin_post: `We used to spend half a day on show notes after every episode.\n\nNow "${title}" goes from upload → transcript → summary → draft posts in one pass.\n\nThe unlock isn't more AI — it's a single source of truth (the transcript) feeding everything else.`,
    newsletter: `**This week:** ${title}\n\nTL;DR — Treat every upload as the start of a content system. Transcript first, then summary, then distribution.\n\n**One thing to try:** Pull your strongest quote into LinkedIn within 24 hours of publish.`,
    youtube_description: `${title}\n\nIn this episode we cover the workflow behind modern podcast teams — transcription, summaries, and distribution that compounds.\n\n⏱️ Timestamps in chapters\n🔔 Subscribe for weekly creator systems\n\n#podcast #ai #creators`,
    hashtags: `#podcast #videocast #contentstrategy #AItools #creators #showNotes #PodcastOS`,
    clips: `Clip 1 (0:01:12) — “Upload is the start of a content system”\nClip 2 (0:09:20) — Summary as a decision artifact\nClip 3 (0:14:05) — Cold opens that create tension`,
    timestamps: `0:00 Intro\n1:12 Content systems\n4:45 Transcription foundation\n9:20 Summaries for teams\n14:05 Cold opens\n18:40 Close`,
    transcript: getDemoTranscript(),
  };
  return map[type] ?? `Generated ${type} for ${title}.`;
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export { buildDemoSegments };
