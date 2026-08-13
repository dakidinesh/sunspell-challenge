import { z } from "zod";

export const thumbnailSourceSchema = z.enum(["episode", "clip"]);

export const thumbnailConceptPayloadSchema = z.object({
  conceptTitle: z.string().min(1),
  thumbnailText: z.string().min(1).max(80),
  visualDescription: z.string().min(1),
  emotion: z.string().min(1),
  facialExpression: z.string().min(1),
  backgroundIdea: z.string().min(1),
  colorPalette: z.string().min(1),
  whyItWorks: z.string().min(1),
  ctrPrediction: z.number().min(0).max(100),
  targetAudience: z.string().min(1),
});

export const thumbnailConceptsResponseSchema = z.object({
  concepts: z.array(thumbnailConceptPayloadSchema).min(1).max(8),
});

export const generateConceptsBodySchema = z
  .object({
    sourceType: thumbnailSourceSchema,
    episodeId: z.string().optional(),
    clipId: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.sourceType === "episode" && !val.episodeId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "episodeId is required for episode source",
        path: ["episodeId"],
      });
    }
    if (val.sourceType === "clip" && !val.clipId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "clipId is required for clip source",
        path: ["clipId"],
      });
    }
  });

export const updateConceptBodySchema = z.object({
  conceptTitle: z.string().min(1).optional(),
  thumbnailText: z.string().min(1).max(80).optional(),
  visualDescription: z.string().min(1).optional(),
  emotion: z.string().min(1).optional(),
  facialExpression: z.string().min(1).optional(),
  backgroundIdea: z.string().min(1).optional(),
  colorPalette: z.string().min(1).optional(),
  whyItWorks: z.string().min(1).optional(),
  ctrPrediction: z.number().min(0).max(100).optional(),
  targetAudience: z.string().min(1).optional(),
});

export type ThumbnailConceptPayload = z.infer<
  typeof thumbnailConceptPayloadSchema
>;
