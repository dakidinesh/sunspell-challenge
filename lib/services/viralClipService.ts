import { randomUUID } from "crypto";
import OpenAI from "openai";
import { z } from "zod";
import {
  getEpisode,
  isDemoMode,
  replaceClipsForEpisode,
} from "@/lib/demo/store";
import type { Clip, Episode, TranscriptSegment, ViralClipSuggestion } from "@/types";

const suggestionSchema = z.object({
  title: z.string().min(1),
  start_time: z.number(),
  end_time: z.number(),
  duration: z.number().optional(),
  virality_score: z.number().min(0).max(100),
  retention_score: z.number().min(0).max(100),
  hook: z.string().min(1),
  reason: z.string().min(1),
  emotion: z.string().min(1),
  topic: z.string().min(1),
  hashtags: z.array(z.string()).default([]),
  youtube_title: z.string().min(1),
  description: z.string().min(1),
  best_quote: z.string().min(1),
});

const responseSchema = z.object({
  clips: z.array(suggestionSchema).min(1).max(10),
});

const MIN_CLIP = 15;
const MAX_CLIP = 90;

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return null;
}

/** Coerce model scores to 0–100 (models often return 1–10). */
function normalizeScore0to100(value: number | null, fallback: number): number {
  const raw = value ?? fallback;
  const scaled = raw > 0 && raw <= 10 ? raw * 10 : raw;
  return Math.round(Math.min(100, Math.max(0, scaled)));
}

/** Map alternate model shapes (start/end/highlight) into our schema. */
function normalizeClipItems(raw: unknown): ViralClipSuggestion[] {
  const root =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(root.clips)
      ? root.clips
      : [];

  const out: ViralClipSuggestion[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const start = asNumber(r.start_time ?? r.startTime ?? r.start);
    const end = asNumber(r.end_time ?? r.endTime ?? r.end);
    if (start === null || end === null || end <= start) continue;

    const title = asString(r.title, asString(r.hook, asString(r.topic, "Viral moment")));
    const hook = asString(r.hook, title);
    const reason = asString(r.reason, asString(r.description, "High-signal moment from the episode."));
    const description = asString(r.description, reason);
    const bestQuote = asString(
      r.best_quote ?? r.bestQuote ?? r.highlight ?? r.quote,
      hook
    );
    const youtubeTitle = asString(
      r.youtube_title ?? r.youtubeTitle,
      title.slice(0, 80)
    );
    const hashtags = Array.isArray(r.hashtags)
      ? r.hashtags.map((t) => asString(t)).filter(Boolean)
      : ["#podcast", "#clip"];

    out.push({
      title,
      start_time: start,
      end_time: end,
      duration: asNumber(r.duration) ?? Math.max(0, end - start),
      virality_score: normalizeScore0to100(
        asNumber(r.virality_score ?? r.viralityScore),
        75
      ),
      retention_score: normalizeScore0to100(
        asNumber(r.retention_score ?? r.retentionScore),
        70
      ),
      hook,
      reason,
      emotion: asString(r.emotion, "curiosity"),
      topic: asString(r.topic, "Episode highlight"),
      hashtags,
      youtube_title: youtubeTitle,
      description,
      best_quote: bestQuote,
    });
  }
  return out;
}

function parseClipPayload(rawText: string): ViralClipSuggestion[] {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error("OpenAI returned non-JSON clip payload.");
  }
  const normalized = normalizeClipItems(json);
  if (normalized.length === 0) {
    // Last attempt: strict zod for clearer errors
    responseSchema.parse(json);
    throw new Error("OpenAI returned no usable clips.");
  }
  return normalized;
}

function formatTs(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function snapToSegments(
  start: number,
  end: number,
  segments: TranscriptSegment[],
  episodeDuration: number
) {
  let s = Math.max(0, start);
  let e = Math.min(episodeDuration || end, end);
  if (e <= s) e = s + MIN_CLIP;

  if (segments.length > 0) {
    const nearestStart = segments.reduce((best, seg) =>
      Math.abs(seg.start - s) < Math.abs(best.start - s) ? seg : best
    );
    const nearestEnd = segments.reduce((best, seg) =>
      Math.abs(seg.end - e) < Math.abs(best.end - e) ? seg : best
    );
    s = nearestStart.start;
    e = Math.max(nearestEnd.end, s + MIN_CLIP);
  }

  if (e - s > MAX_CLIP) e = s + MAX_CLIP;
  if (e - s < MIN_CLIP) e = Math.min((episodeDuration || s + MIN_CLIP), s + MIN_CLIP);
  if (e <= s) e = s + MIN_CLIP;

  return { start: Math.round(s * 10) / 10, end: Math.round(e * 10) / 10 };
}

function buildTimeline(segments: TranscriptSegment[], transcript: string) {
  if (segments.length > 0) {
    return segments
      .map((seg) => `[${formatTs(seg.start)}–${formatTs(seg.end)}] ${seg.text}`)
      .join("\n");
  }
  return transcript.slice(0, 12000);
}

function demoSuggestions(episode: Episode): ViralClipSuggestion[] {
  const segments =
    episode.transcriptSegments && episode.transcriptSegments.length > 0
      ? episode.transcriptSegments
      : [
          { start: 0, end: 45, text: "Cold open" },
          { start: 72, end: 130, text: "Core insight" },
          { start: 285, end: 350, text: "Practical framework" },
          { start: 560, end: 640, text: "Quotable takeaway" },
        ];

  const picks = segments.slice(0, 5);
  return picks.map((seg, i) => {
    const start = seg.start;
    const end = Math.min(seg.end, start + 55);
    const duration = Math.max(MIN_CLIP, end - start);
    const quote = seg.text.slice(0, 120);
    return {
      title: [
        "The line that stops the scroll",
        "Upload is not the finish line",
        "Transcript as your content OS",
        "Cold open that creates tension",
        "What teams decide next",
      ][i % 5],
      start_time: start,
      end_time: start + duration,
      duration,
      virality_score: 92 - i * 7,
      retention_score: 88 - i * 5,
      hook: `Stay for this: ${quote}`,
      reason:
        "Strong opinionated hook with a clear payoff — ideal for a mid-feed YouTube clip.",
      emotion: ["curiosity", "urgency", "confidence", "inspiration", "clarity"][i % 5],
      topic: episode.title.slice(0, 48) || "Creator workflow",
      hashtags: ["#podcast", "#creators", "#AI", "#videoclip"],
      youtube_title: `${quote.slice(0, 60) || episode.title} | Podcast clip`,
      description: `Clip from “${episode.title}”. ${quote}`,
      best_quote: quote || "The creators who win learn faster from every episode.",
    };
  });
}

function suggestionToClip(
  episodeId: string,
  s: ViralClipSuggestion,
  segments: TranscriptSegment[],
  episodeDuration: number
): Clip {
  const snapped = snapToSegments(s.start_time, s.end_time, segments, episodeDuration);
  const duration = Math.round((snapped.end - snapped.start) * 10) / 10;
  return {
    id: `clip_${randomUUID().slice(0, 12)}`,
    episodeId,
    title: s.title,
    startTime: snapped.start,
    endTime: snapped.end,
    duration,
    viralityScore: normalizeScore0to100(s.virality_score, 75),
    retentionScore: normalizeScore0to100(s.retention_score, 70),
    hook: s.hook,
    reason: s.reason,
    emotion: s.emotion,
    topic: s.topic,
    hashtags: s.hashtags,
    youtubeTitle: s.youtube_title,
    description: s.description,
    bestQuote: s.best_quote,
    exportedVideoUrl: null,
    exportStatus: "idle",
    exportError: null,
    youtubeVideoId: null,
    youtubeUrl: null,
    youtubePrivacy: null,
    youtubeUploadStatus: "idle",
    youtubeUploadError: null,
    youtubeUploadedAt: null,
    createdAt: new Date().toISOString(),
  };
}

async function callOpenAI(episode: Episode): Promise<ViralClipSuggestion[]> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const segments = episode.transcriptSegments ?? [];
  const timeline = buildTimeline(segments, episode.transcript ?? "");
  const duration = episode.durationSeconds || 1200;

  const instructions = `You are PodcastOS viral clip analyst. Identify the best horizontal YouTube clip moments from a podcast transcript.
Return 4-8 clips. Each clip should be ${MIN_CLIP}-${MAX_CLIP} seconds.
Scores use integers from 0 to 100 (not 0–10). Prefer hooks, quotable lines, emotional peaks, and clear topic payoffs.
Timestamps are seconds from episode start (0 to ${duration}).
Respond with JSON only matching the schema.`;

  const userInput = `Episode title: ${episode.title}
Episode duration seconds: ${duration}

Timed transcript:
${timeline}

Full transcript excerpt:
${(episode.transcript ?? "").slice(0, 10000)}`;

  const jsonSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
      clips: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string" },
            start_time: { type: "number" },
            end_time: { type: "number" },
            duration: { type: "number" },
            virality_score: { type: "number" },
            retention_score: { type: "number" },
            hook: { type: "string" },
            reason: { type: "string" },
            emotion: { type: "string" },
            topic: { type: "string" },
            hashtags: { type: "array", items: { type: "string" } },
            youtube_title: { type: "string" },
            description: { type: "string" },
            best_quote: { type: "string" },
          },
          required: [
            "title",
            "start_time",
            "end_time",
            "duration",
            "virality_score",
            "retention_score",
            "hook",
            "reason",
            "emotion",
            "topic",
            "hashtags",
            "youtube_title",
            "description",
            "best_quote",
          ],
        },
      },
    },
    required: ["clips"],
  };

  try {

    const response = await openai.responses.create({
      model: "gpt-4o-mini",
      instructions,
      input: userInput,
      text: {
        format: {
          type: "json_schema",
          name: "viral_clips",
          strict: true,
          schema: jsonSchema,
        },
      },
    });

    const text =
      response.output_text ||
      response.output
        ?.map((item) => {
          if (item.type === "message") {
            return item.content
              ?.map((c) => (c.type === "output_text" ? c.text : ""))
              .join("");
          }
          return "";
        })
        .join("") ||
      "";

    const clips = parseClipPayload(text);
    return clips;
  } catch (primaryErr) {

    // Fallback: chat completions JSON mode
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: instructions },
          {
            role: "user",
            content: `${userInput}

Return JSON with this exact shape:
{
  "clips": [
    {
      "title": "string",
      "start_time": 0,
      "end_time": 30,
      "duration": 30,
      "virality_score": 80,
      "retention_score": 75,
      "hook": "string",
      "reason": "string",
      "emotion": "string",
      "topic": "string",
      "hashtags": ["#podcast"],
      "youtube_title": "string",
      "description": "string",
      "best_quote": "string"
    }
  ]
}`,
          },
        ],
      });
      const raw = completion.choices[0]?.message?.content ?? "{}";
      const clips = parseClipPayload(raw);
      return clips;
    } catch (fallbackErr) {
      throw new Error(
        `OpenAI viral clip generation failed: ${
          fallbackErr instanceof Error
            ? fallbackErr.message
            : primaryErr instanceof Error
              ? primaryErr.message
              : String(primaryErr)
        }`
      );
    }
  }
}

export async function generateViralClips(episodeId: string): Promise<Clip[]> {
  const episode = await getEpisode(episodeId);
  if (!episode) {
    throw Object.assign(new Error("Episode not found."), { status: 404 });
  }
  if (!episode.transcript?.trim() && !(episode.transcriptSegments?.length)) {
    throw Object.assign(
      new Error(
        "This episode has no transcript yet. Upload and process media first."
      ),
      { status: 422 }
    );
  }

  const segments = episode.transcriptSegments ?? [];
  const duration = episode.durationSeconds || 1200;

  let suggestions: ViralClipSuggestion[];
  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 900));
    suggestions = demoSuggestions(episode);
  } else {
    suggestions = await callOpenAI(episode);
  }

  const clips = suggestions.map((s) =>
    suggestionToClip(episodeId, s, segments, duration)
  );

  await replaceClipsForEpisode(episodeId, clips);
  return clips;
}
