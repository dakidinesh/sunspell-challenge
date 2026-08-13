import OpenAI from "openai";
import { getPrisma } from "@/lib/db";
import { isDemoMode } from "@/lib/demo/store";
import {
  buildThumbnailContext,
  type ThumbnailContext,
} from "@/lib/services/thumbnailContext";
import { mapThumbnailConcept } from "@/lib/thumbnails/mappers";
import {
  thumbnailConceptsResponseSchema,
  type ThumbnailConceptPayload,
  updateConceptBodySchema,
} from "@/lib/thumbnails/schemas";
import type { ThumbnailConcept, ThumbnailSourceType } from "@/types";
import type { z } from "zod";

function demoConcepts(ctx: ThumbnailContext): ThumbnailConceptPayload[] {
  const base = ctx.title.slice(0, 40);
  return [
    {
      conceptTitle: "Bold Hook",
      thumbnailText: "Stop Scrolling",
      visualDescription: `Close-up creator reaction with oversized text "${base}" energy`,
      emotion: "urgency",
      facialExpression: "wide-eyed surprise",
      backgroundIdea: "dark gradient with teal light streak",
      colorPalette: "deep teal, warm amber, near-black",
      whyItWorks: "High contrast + short command text drives curiosity clicks",
      ctrPrediction: 88,
      targetAudience: "YouTube Shorts and podcast fans",
    },
    {
      conceptTitle: "Quote Punch",
      thumbnailText: "The Real Secret",
      visualDescription: "Split layout with quote space and cinematic portrait",
      emotion: "authority",
      facialExpression: "confident half-smile",
      backgroundIdea: "soft bokeh studio with paper texture",
      colorPalette: "cream, charcoal, teal accent",
      whyItWorks: "Quote-style framing feels native to podcast audiences",
      ctrPrediction: 84,
      targetAudience: "Professionals who listen while commuting",
    },
    {
      conceptTitle: "Contradiction",
      thumbnailText: "You're Doing It Wrong",
      visualDescription: "Red X motif vs green check with host pointing",
      emotion: "challenge",
      facialExpression: "serious eyebrow raise",
      backgroundIdea: "clean geometric panels",
      colorPalette: "red, green, white, navy",
      whyItWorks: "Contrarian framing spikes pattern interrupt CTR",
      ctrPrediction: 91,
      targetAudience: "Creators looking for growth tactics",
    },
    {
      conceptTitle: "Story Beat",
      thumbnailText: "3 Minutes Later",
      visualDescription: "Before/after energy with motion blur accents",
      emotion: "curiosity",
      facialExpression: "intrigued lean-in",
      backgroundIdea: "cinematic depth of field hallway",
      colorPalette: "indigo, gold, soft white",
      whyItWorks: "Time-jump language promises payoff without spoilers",
      ctrPrediction: 86,
      targetAudience: "Story-driven YouTube viewers",
    },
    {
      conceptTitle: "Emotional Peak",
      thumbnailText: "This Hits Hard",
      visualDescription: "Emotional close-up with big readable type on left third",
      emotion: "intensity",
      facialExpression: "emotional focus",
      backgroundIdea: "moody teal rim light",
      colorPalette: "teal, magenta edge light, black",
      whyItWorks: "Emotion + sparse text maximizes mobile readability",
      ctrPrediction: 89,
      targetAudience: "Mobile YouTube feed browsers",
    },
  ];
}

function buildPrompt(ctx: ThumbnailContext) {
  return `You are an expert YouTube growth strategist and thumbnail designer.

Analyze this ${ctx.sourceType === "clip" ? "podcast clip" : "full podcast episode"} and generate five different thumbnail concepts.

Source title: ${ctx.title}
Podcast / episode topic: ${ctx.topicLabel}
${ctx.hook ? `Hook: ${ctx.hook}` : ""}
${ctx.reason ? `Why it works: ${ctx.reason}` : ""}
${ctx.topic ? `Topic: ${ctx.topic}` : ""}
${ctx.bestQuote ? `Best quote: ${ctx.bestQuote}` : ""}
${ctx.emotion ? `Emotion: ${ctx.emotion}` : ""}
${ctx.viralityScore != null ? `Virality score: ${ctx.viralityScore}` : ""}
${ctx.summaryTldr ? `Summary: ${ctx.summaryTldr}` : ""}
${ctx.audienceSummary ? `Audience: ${ctx.audienceSummary}` : ""}

Transcript excerpt:
${ctx.transcriptExcerpt}

Each concept must include:
conceptTitle, thumbnailText (maximum 5 words), visualDescription, emotion, facialExpression, backgroundIdea, colorPalette, whyItWorks, ctrPrediction (0-100), targetAudience.

Return JSON only with shape { "concepts": [ ... ] }.`;
}

const conceptJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    concepts: {
      type: "array",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          conceptTitle: { type: "string" },
          thumbnailText: { type: "string" },
          visualDescription: { type: "string" },
          emotion: { type: "string" },
          facialExpression: { type: "string" },
          backgroundIdea: { type: "string" },
          colorPalette: { type: "string" },
          whyItWorks: { type: "string" },
          ctrPrediction: { type: "number" },
          targetAudience: { type: "string" },
        },
        required: [
          "conceptTitle",
          "thumbnailText",
          "visualDescription",
          "emotion",
          "facialExpression",
          "backgroundIdea",
          "colorPalette",
          "whyItWorks",
          "ctrPrediction",
          "targetAudience",
        ],
      },
    },
  },
  required: ["concepts"],
};

async function callOpenAIConcepts(
  ctx: ThumbnailContext
): Promise<ThumbnailConceptPayload[]> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const instructions =
    "You are PodcastOS Thumbnail Strategist. Return valid JSON only.";
  const input = buildPrompt(ctx);

  try {
    const response = await openai.responses.create({
      model: "gpt-4o-mini",
      instructions,
      input,
      text: {
        format: {
          type: "json_schema",
          name: "thumbnail_concepts",
          strict: true,
          schema: conceptJsonSchema,
        },
      },
    });
    const text = response.output_text || "";
    const parsed = thumbnailConceptsResponseSchema.parse(JSON.parse(text));
    return parsed.concepts.slice(0, 5);
  } catch {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: input },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = thumbnailConceptsResponseSchema.parse(JSON.parse(raw));
    return parsed.concepts.slice(0, 5);
  }
}

async function persistConcepts(
  ctx: ThumbnailContext,
  payloads: ThumbnailConceptPayload[]
): Promise<ThumbnailConcept[]> {
  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(
      new Error(
        "Database is required for thumbnail concepts. Set DATABASE_URL and run npx prisma generate."
      ),
      { status: 503 }
    );
  }

  // Replace prior concept set for this source (keep studio focused on latest run)
  if (ctx.sourceType === "clip" && ctx.clipId) {
    await prisma.thumbnailConcept.deleteMany({ where: { clipId: ctx.clipId } });
  } else if (ctx.episodeId) {
    await prisma.thumbnailConcept.deleteMany({
      where: { episodeId: ctx.episodeId, sourceType: "episode" },
    });
  }

  const created = [];
  for (const p of payloads) {
    const row = await prisma.thumbnailConcept.create({
      data: {
        sourceType: ctx.sourceType,
        episodeId: ctx.sourceType === "episode" ? ctx.episodeId : ctx.episodeId,
        clipId: ctx.sourceType === "clip" ? ctx.clipId : null,
        conceptTitle: p.conceptTitle,
        thumbnailText: p.thumbnailText,
        visualDescription: p.visualDescription,
        emotion: p.emotion,
        facialExpression: p.facialExpression,
        backgroundIdea: p.backgroundIdea,
        colorPalette: p.colorPalette,
        whyItWorks: p.whyItWorks,
        ctrPrediction: Math.round(p.ctrPrediction),
        targetAudience: p.targetAudience,
      },
      include: { images: true },
    });
    created.push(mapThumbnailConcept(row));
  }
  return created;
}

export async function generateThumbnailConcepts(input: {
  sourceType: ThumbnailSourceType;
  episodeId?: string;
  clipId?: string;
}): Promise<ThumbnailConcept[]> {
  const ctx = await buildThumbnailContext(input);
  const payloads = isDemoMode()
    ? demoConcepts(ctx)
    : await callOpenAIConcepts(ctx);
  return persistConcepts(ctx, payloads);
}

export async function listThumbnailConcepts(input: {
  sourceType: ThumbnailSourceType;
  episodeId?: string;
  clipId?: string;
}): Promise<ThumbnailConcept[]> {
  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(
      new Error(
        "Database client unavailable. Restart the dev server after running npx prisma generate."
      ),
      { status: 503 }
    );
  }

  const where =
    input.sourceType === "clip"
      ? { sourceType: "clip" as const, clipId: input.clipId! }
      : { sourceType: "episode" as const, episodeId: input.episodeId! };

  const rows = await prisma.thumbnailConcept.findMany({
    where,
    include: { images: { orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapThumbnailConcept);
}

export async function getThumbnailConcept(id: string) {
  const prisma = getPrisma();
  if (!prisma) return null;
  const row = await prisma.thumbnailConcept.findUnique({
    where: { id },
    include: { images: { orderBy: { createdAt: "desc" } } },
  });
  return row ? mapThumbnailConcept(row) : null;
}

export async function updateThumbnailConcept(
  id: string,
  patch: z.infer<typeof updateConceptBodySchema>
): Promise<ThumbnailConcept | null> {
  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(new Error("Database required"), { status: 503 });
  }
  const data = updateConceptBodySchema.parse(patch);
  const row = await prisma.thumbnailConcept.update({
    where: { id },
    data,
    include: { images: { orderBy: { createdAt: "desc" } } },
  });
  return mapThumbnailConcept(row);
}
