import OpenAI from "openai";
import { getPrisma } from "@/lib/db";
import {
  audienceInsightAiSchema,
  classificationBatchSchema,
  type AudienceInsightAi,
} from "@/lib/audience-insights/schemas";
import { assertKnownYoutubeVideo } from "@/lib/services/youtubeCommentService";
import type { AudienceInsight, CommentCategory, YouTubeComment } from "@/types";

const BATCH_SIZE = 100;
const MAX_ANALYZE = 5000;
const MAX_TEXT = 400;

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(
      new Error("Database is required for Audience Insights. Set DATABASE_URL."),
      { status: 503 }
    );
  }
  return prisma;
}

function requireOpenAI() {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw Object.assign(
      new Error("OPENAI_API_KEY is not configured."),
      { status: 503 }
    );
  }
  return new OpenAI({ apiKey: key });
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function truncate(text: string, max = MAX_TEXT) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

function formatCommentsForPrompt(
  comments: Pick<
    YouTubeComment,
    "youtubeCommentId" | "authorName" | "text" | "likeCount"
  >[]
) {
  return comments
    .map(
      (c, i) =>
        `[${i + 1}] id=${c.youtubeCommentId} likes=${c.likeCount} author=${c.authorName}\n${truncate(c.text)}`
    )
    .join("\n\n");
}

function extractOutputText(response: {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}) {
  if (response.output_text) return response.output_text;
  return (
    response.output
      ?.map((item) => {
        if (item.type === "message") {
          return item.content
            ?.map((c) => (c.type === "output_text" ? c.text ?? "" : ""))
            .join("");
        }
        return "";
      })
      .join("") || ""
  );
}

async function callJsonModel(
  openai: OpenAI,
  instructions: string,
  userInput: string,
  schemaName: string,
  jsonSchema: Record<string, unknown>
): Promise<unknown> {
  try {
    const response = await openai.responses.create({
      model: "gpt-4o-mini",
      instructions,
      input: userInput,
      text: {
        format: {
          type: "json_schema",
          name: schemaName,
          strict: true,
          schema: jsonSchema,
        },
      },
    });
    const text = extractOutputText(response);
    return JSON.parse(text);
  } catch {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: userInput },
      ],
    });
    const text = completion.choices[0]?.message?.content ?? "{}";
    return JSON.parse(text);
  }
}

const insightJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" },
    sentiment: {
      type: "object",
      additionalProperties: false,
      properties: {
        positive: { type: "number" },
        neutral: { type: "number" },
        negative: { type: "number" },
      },
      required: ["positive", "neutral", "negative"],
    },
    mostLoved: { type: "array", items: { type: "string" } },
    complaints: { type: "array", items: { type: "string" } },
    questions: { type: "array", items: { type: "string" } },
    featureRequests: { type: "array", items: { type: "string" } },
    recommendations: { type: "array", items: { type: "string" } },
    topComments: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          commentId: { type: "string" },
          reason: { type: "string" },
          category: { type: "string" },
          score: { type: "number" },
        },
        required: ["commentId", "reason", "category", "score"],
      },
    },
  },
  required: [
    "summary",
    "sentiment",
    "mostLoved",
    "complaints",
    "questions",
    "featureRequests",
    "recommendations",
    "topComments",
  ],
};

const classificationJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    classifications: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          commentId: { type: "string" },
          category: {
            type: "string",
            enum: [
              "praise",
              "question",
              "suggestion",
              "complaint",
              "bug_report",
              "discussion",
              "spam",
            ],
          },
        },
        required: ["commentId", "category"],
      },
    },
  },
  required: ["classifications"],
};

function normalizeSentiment(s: AudienceInsightAi["sentiment"]) {
  let positive = Math.round(Math.max(0, Math.min(100, s.positive)));
  let neutral = Math.round(Math.max(0, Math.min(100, s.neutral)));
  let negative = Math.round(Math.max(0, Math.min(100, s.negative)));
  const sum = positive + neutral + negative;
  if (sum === 0) return { positive: 34, neutral: 33, negative: 33 };
  if (sum !== 100) {
    positive = Math.round((positive / sum) * 100);
    neutral = Math.round((neutral / sum) * 100);
    negative = Math.max(0, 100 - positive - neutral);
  }
  return { positive, neutral, negative };
}

function uniqStrings(items: string[], max = 8) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const t = raw.trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

function mergePartials(partials: AudienceInsightAi[]): AudienceInsightAi {
  if (partials.length === 1) return partials[0]!;
  const avg = (pick: (p: AudienceInsightAi) => number) =>
    Math.round(
      partials.reduce((s, p) => s + pick(p), 0) / Math.max(1, partials.length)
    );

  const topMap = new Map<
    string,
    { commentId: string; reason: string; category: string; score: number }
  >();
  for (const p of partials) {
    for (const t of p.topComments) {
      const prev = topMap.get(t.commentId);
      if (!prev || t.score > prev.score) topMap.set(t.commentId, t);
    }
  }

  return {
    summary: partials.map((p) => p.summary).join(" "),
    sentiment: {
      positive: avg((p) => p.sentiment.positive),
      neutral: avg((p) => p.sentiment.neutral),
      negative: avg((p) => p.sentiment.negative),
    },
    mostLoved: uniqStrings(partials.flatMap((p) => p.mostLoved)),
    complaints: uniqStrings(partials.flatMap((p) => p.complaints)),
    questions: uniqStrings(partials.flatMap((p) => p.questions)),
    featureRequests: uniqStrings(partials.flatMap((p) => p.featureRequests)),
    recommendations: uniqStrings(partials.flatMap((p) => p.recommendations)),
    topComments: [...topMap.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5),
  };
}

function parseJsonArray(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function parseTopComments(raw: string): AudienceInsight["topComments"] {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v
      .filter((x) => x && typeof x === "object")
      .map((x) => ({
        commentId: String((x as { commentId?: string }).commentId ?? ""),
        reason: String((x as { reason?: string }).reason ?? ""),
        category: String((x as { category?: string }).category ?? ""),
        score: Number((x as { score?: number }).score ?? 0),
      }))
      .filter((x) => x.commentId);
  } catch {
    return [];
  }
}

function toInsightDto(row: {
  id: string;
  youtubeVideoId: string;
  summary: string;
  positivePercentage: number;
  neutralPercentage: number;
  negativePercentage: number;
  mostLoved: string;
  complaints: string;
  questions: string;
  featureRequests: string;
  recommendations: string;
  topComments: string;
  generatedAt: Date;
}): AudienceInsight {
  return {
    id: row.id,
    youtubeVideoId: row.youtubeVideoId,
    summary: row.summary,
    positivePercentage: row.positivePercentage,
    neutralPercentage: row.neutralPercentage,
    negativePercentage: row.negativePercentage,
    mostLoved: parseJsonArray(row.mostLoved),
    complaints: parseJsonArray(row.complaints),
    questions: parseJsonArray(row.questions),
    featureRequests: parseJsonArray(row.featureRequests),
    recommendations: parseJsonArray(row.recommendations),
    topComments: parseTopComments(row.topComments),
    generatedAt: row.generatedAt.toISOString(),
  };
}

export async function getAudienceInsight(youtubeVideoId: string) {
  const prisma = requirePrisma();
  await assertKnownYoutubeVideo(youtubeVideoId);
  const row = await prisma.audienceInsight.findUnique({
    where: { youtubeVideoId },
  });
  if (!row) return null;
  return toInsightDto(row);
}

async function classifyBatch(
  openai: OpenAI,
  comments: YouTubeComment[]
): Promise<Map<string, CommentCategory>> {
  const raw = await callJsonModel(
    openai,
    `Classify each YouTube comment into exactly one category:
praise, question, suggestion, complaint, bug_report, discussion, spam.
Return JSON with classifications array of { commentId, category }.
Use the exact commentId values provided.`,
    formatCommentsForPrompt(comments),
    "comment_classifications",
    classificationJsonSchema
  );
  const parsed = classificationBatchSchema.safeParse(raw);
  const map = new Map<string, CommentCategory>();
  if (!parsed.success) return map;
  for (const c of parsed.data.classifications) {
    map.set(c.commentId, c.category);
  }
  return map;
}

async function insightBatch(
  openai: OpenAI,
  comments: YouTubeComment[],
  mode: "partial" | "final",
  extraContext?: string
): Promise<AudienceInsightAi> {
  const instructions = `You are PodcastOS Audience Insights analyst.
Analyze YouTube comments for patterns — do not merely paraphrase.
Return structured JSON with:
- summary: concise audience overview
- sentiment: positive/neutral/negative percentages that sum ~100
- mostLoved: top themes viewers loved (short phrases)
- complaints: common criticisms
- questions: frequent questions
- featureRequests: requested features/content
- recommendations: actionable advice for the creator
- topComments: up to 5 most valuable comments with exact commentId, reason, category, score 0-100
${mode === "final" ? "Merge the intermediate batch summaries into one coherent final report." : "This is one batch of a larger discussion; focus on patterns in this batch."}`;

  const userInput =
    mode === "final" && extraContext
      ? `Intermediate batch summaries (JSON):\n${extraContext}\n\nAlso consider these high-signal comments:\n${formatCommentsForPrompt(comments.slice(0, 40))}`
      : formatCommentsForPrompt(comments);

  const raw = await callJsonModel(
    openai,
    instructions,
    userInput,
    "audience_insights",
    insightJsonSchema
  );
  const parsed = audienceInsightAiSchema.safeParse(raw);
  if (!parsed.success) {
    throw Object.assign(
      new Error("AI returned invalid audience insights JSON."),
      { status: 502 }
    );
  }
  return {
    ...parsed.data,
    sentiment: normalizeSentiment(parsed.data.sentiment),
  };
}

export async function generateAudienceInsight(youtubeVideoId: string) {
  const prisma = requirePrisma();
  await assertKnownYoutubeVideo(youtubeVideoId);
  const openai = requireOpenAI();

  const rows = await prisma.youTubeComment.findMany({
    where: { youtubeVideoId },
    orderBy: [{ likeCount: "desc" }, { publishedAt: "desc" }],
    take: MAX_ANALYZE,
  });

  if (rows.length === 0) {
    throw Object.assign(
      new Error("No comments stored for this video. Fetch comments first."),
      { status: 400 }
    );
  }

  const comments: YouTubeComment[] = rows.map((row) => ({
    id: row.id,
    youtubeCommentId: row.youtubeCommentId,
    youtubeVideoId: row.youtubeVideoId,
    authorName: row.authorName,
    authorChannelId: row.authorChannelId,
    text: row.text,
    likeCount: row.likeCount,
    replyCount: row.replyCount,
    publishedAt: row.publishedAt.toISOString(),
    updatedAtYt: row.updatedAtYt?.toISOString() ?? null,
    parentCommentId: row.parentCommentId,
    isChannelOwner: row.isChannelOwner,
    category: (row.category as CommentCategory | null) ?? null,
    createdAt: row.createdAt.toISOString(),
  }));

  // Pass A: classify in batches
  for (const batch of chunk(comments, BATCH_SIZE)) {
    const map = await classifyBatch(openai, batch);
    for (const [commentId, category] of map) {
      await prisma.youTubeComment.updateMany({
        where: { youtubeCommentId: commentId, youtubeVideoId },
        data: { category },
      });
    }
  }

  // Pass B: partial insights
  const batches = chunk(comments, BATCH_SIZE);
  const partials: AudienceInsightAi[] = [];
  for (const batch of batches) {
    partials.push(await insightBatch(openai, batch, "partial"));
  }

  // Final merge
  let finalInsight: AudienceInsightAi;
  if (partials.length === 1) {
    finalInsight = partials[0]!;
  } else {
    const merged = mergePartials(partials);
    finalInsight = await insightBatch(
      openai,
      comments,
      "final",
      JSON.stringify(partials)
    );
    // Prefer final model output but keep uniq themes if thin
    if (finalInsight.mostLoved.length < 2) {
      finalInsight.mostLoved = uniqStrings([
        ...finalInsight.mostLoved,
        ...merged.mostLoved,
      ]);
    }
    if (finalInsight.topComments.length < 3) {
      finalInsight.topComments = merged.topComments;
    }
  }

  finalInsight.sentiment = normalizeSentiment(finalInsight.sentiment);
  finalInsight.mostLoved = uniqStrings(finalInsight.mostLoved, 5);
  finalInsight.complaints = uniqStrings(finalInsight.complaints, 5);
  finalInsight.questions = uniqStrings(finalInsight.questions, 5);
  finalInsight.featureRequests = uniqStrings(finalInsight.featureRequests, 5);
  finalInsight.recommendations = uniqStrings(finalInsight.recommendations, 8);
  finalInsight.topComments = finalInsight.topComments.slice(0, 5);

  const now = new Date();
  const row = await prisma.audienceInsight.upsert({
    where: { youtubeVideoId },
    create: {
      youtubeVideoId,
      summary: finalInsight.summary,
      positivePercentage: finalInsight.sentiment.positive,
      neutralPercentage: finalInsight.sentiment.neutral,
      negativePercentage: finalInsight.sentiment.negative,
      mostLoved: JSON.stringify(finalInsight.mostLoved),
      complaints: JSON.stringify(finalInsight.complaints),
      questions: JSON.stringify(finalInsight.questions),
      featureRequests: JSON.stringify(finalInsight.featureRequests),
      recommendations: JSON.stringify(finalInsight.recommendations),
      topComments: JSON.stringify(finalInsight.topComments),
      generatedAt: now,
    },
    update: {
      summary: finalInsight.summary,
      positivePercentage: finalInsight.sentiment.positive,
      neutralPercentage: finalInsight.sentiment.neutral,
      negativePercentage: finalInsight.sentiment.negative,
      mostLoved: JSON.stringify(finalInsight.mostLoved),
      complaints: JSON.stringify(finalInsight.complaints),
      questions: JSON.stringify(finalInsight.questions),
      featureRequests: JSON.stringify(finalInsight.featureRequests),
      recommendations: JSON.stringify(finalInsight.recommendations),
      topComments: JSON.stringify(finalInsight.topComments),
      generatedAt: now,
    },
  });

  return toInsightDto(row);
}
