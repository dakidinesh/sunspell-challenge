import type {
  ThumbnailConcept as PrismaConcept,
  ThumbnailImage as PrismaImage,
} from "@prisma/client";
import type { ThumbnailConcept, ThumbnailImage } from "@/types";

export function mapThumbnailImage(row: PrismaImage): ThumbnailImage {
  return {
    id: row.id,
    conceptId: row.conceptId,
    imageUrl: row.imageUrl,
    prompt: row.prompt,
    favorite: row.favorite,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapThumbnailConcept(
  row: PrismaConcept & { images?: PrismaImage[] }
): ThumbnailConcept {
  return {
    id: row.id,
    sourceType: row.sourceType,
    episodeId: row.episodeId,
    clipId: row.clipId,
    conceptTitle: row.conceptTitle,
    thumbnailText: row.thumbnailText,
    visualDescription: row.visualDescription,
    emotion: row.emotion,
    facialExpression: row.facialExpression,
    backgroundIdea: row.backgroundIdea,
    colorPalette: row.colorPalette,
    whyItWorks: row.whyItWorks,
    ctrPrediction: row.ctrPrediction,
    targetAudience: row.targetAudience,
    createdAt: row.createdAt.toISOString(),
    images: row.images?.map(mapThumbnailImage),
  };
}
