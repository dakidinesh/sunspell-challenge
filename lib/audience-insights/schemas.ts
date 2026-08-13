import { z } from "zod";

export const commentCategorySchema = z.enum([
  "praise",
  "question",
  "suggestion",
  "complaint",
  "bug_report",
  "discussion",
  "spam",
]);

export const topCommentSchema = z.object({
  commentId: z.string().min(1),
  reason: z.string().min(1),
  category: z.string().min(1),
  score: z.number().min(0).max(100),
});

export const audienceInsightAiSchema = z.object({
  summary: z.string().min(1),
  sentiment: z.object({
    positive: z.number().min(0).max(100),
    neutral: z.number().min(0).max(100),
    negative: z.number().min(0).max(100),
  }),
  mostLoved: z.array(z.string()).default([]),
  complaints: z.array(z.string()).default([]),
  questions: z.array(z.string()).default([]),
  featureRequests: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  topComments: z.array(topCommentSchema).max(5).default([]),
});

export const classificationBatchSchema = z.object({
  classifications: z.array(
    z.object({
      commentId: z.string().min(1),
      category: commentCategorySchema,
    })
  ),
});

export type AudienceInsightAi = z.infer<typeof audienceInsightAiSchema>;
