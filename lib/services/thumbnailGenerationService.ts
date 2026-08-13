import { getPrisma } from "@/lib/db";
import { isDemoMode } from "@/lib/demo/store";
import { getThumbnailConcept } from "@/lib/services/thumbnailConceptService";
import { buildThumbnailContext } from "@/lib/services/thumbnailContext";
import { getImageGenerationProvider } from "@/lib/thumbnails/imageGenerationProvider";
import { mapThumbnailImage } from "@/lib/thumbnails/mappers";
import { isR2Configured, uploadThumbnailMedia } from "@/lib/storage/r2";
import type { ThumbnailImage, ThumbnailSourceType } from "@/types";

function buildImagePrompt(input: {
  topicLabel: string;
  title: string;
  concept: {
    conceptTitle: string;
    thumbnailText: string;
    visualDescription: string;
    emotion: string;
    facialExpression: string;
    backgroundIdea: string;
    colorPalette: string;
  };
}) {
  return `Create a professional YouTube thumbnail illustration, cinematic lighting, high contrast, modern creator aesthetic. 16:9 landscape composition.

Podcast topic: ${input.topicLabel}
Title context: ${input.title}
Concept name: ${input.concept.conceptTitle}
Bold on-image text (max a few words, large readable typography): "${input.concept.thumbnailText}"
Scene / visual idea: ${input.concept.visualDescription}
Mood / emotion (abstract, not a real celebrity): ${input.concept.emotion}
Presenter style: stylized creator or silhouette host — do NOT depict a real identifiable person.
Background idea: ${input.concept.backgroundIdea}
Color palette: ${input.concept.colorPalette}

Rules:
- Clean left or right third reserved for big text
- High contrast, sharp focus, no watermarks, no UI chrome, no blurry letters
- Avoid gore, hate, or sexual content
- YouTube thumbnail look, premium SaaS / creator brand quality`;
}

function demoPngPlaceholder(): Buffer {
  // 1x1 PNG
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
}

export async function generateThumbnailImages(
  conceptId: string
): Promise<ThumbnailImage[]> {
  const concept = await getThumbnailConcept(conceptId);
  if (!concept) {
    throw Object.assign(new Error("Concept not found."), { status: 404 });
  }

  const ctx = await buildThumbnailContext({
    sourceType: concept.sourceType,
    episodeId: concept.episodeId ?? undefined,
    clipId: concept.clipId ?? undefined,
  });

  const sourceId =
    concept.sourceType === "clip" ? concept.clipId! : concept.episodeId!;
  const prompt = buildImagePrompt({
    topicLabel: ctx.topicLabel,
    title: ctx.title,
    concept,
  });

  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(
      new Error("Database is required for thumbnail images."),
      { status: 503 }
    );
  }

  if (!isR2Configured() && !isDemoMode()) {
    throw Object.assign(
      new Error("Cloudflare R2 is required to store thumbnail images."),
      { status: 503 }
    );
  }

  let generated: { bytes: Buffer; revisedPrompt?: string }[];
  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 800));
    generated = Array.from({ length: 4 }, () => ({
      bytes: demoPngPlaceholder(),
      revisedPrompt: prompt,
    }));
  } else {
    const provider = getImageGenerationProvider();
    generated = await provider.generate({
      prompt,
      size: "1280x720",
      n: 4,
    });
  }

  const saved: ThumbnailImage[] = [];
  for (let i = 0; i < generated.length; i++) {
    let imageUrl: string;
    if (isR2Configured()) {
      try {
        const uploaded = await uploadThumbnailMedia({
          sourceType: concept.sourceType,
          sourceId,
          conceptId: concept.id,
          index: i + 1,
          body: generated[i].bytes,
        });
        imageUrl = uploaded.mediaUrl;
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        const friendly = /bad record mac|EPROTO|SSL|TLS/i.test(raw)
          ? "Cloudflare R2 upload failed (TLS). Wait a moment and click Generate Images again."
          : `Cloudflare R2 upload failed: ${raw.slice(0, 200)}`;
        throw Object.assign(new Error(friendly), { status: 502 });
      }
    } else {
      // Demo without R2: data URL (tiny placeholder)
      imageUrl = `data:image/png;base64,${generated[i].bytes.toString("base64")}`;
    }

    const row = await prisma.thumbnailImage.create({
      data: {
        conceptId: concept.id,
        imageUrl,
        prompt: generated[i].revisedPrompt || prompt,
        favorite: false,
      },
    });
    saved.push(mapThumbnailImage(row));
  }

  return saved;
}

export async function listThumbnailImages(input: {
  sourceType: ThumbnailSourceType;
  episodeId?: string;
  clipId?: string;
}): Promise<ThumbnailImage[]> {
  const prisma = getPrisma();
  if (!prisma) return [];

  const concepts = await prisma.thumbnailConcept.findMany({
    where:
      input.sourceType === "clip"
        ? { sourceType: "clip", clipId: input.clipId! }
        : { sourceType: "episode", episodeId: input.episodeId! },
    select: { id: true },
  });
  const ids = concepts.map((c) => c.id);
  if (!ids.length) return [];

  const rows = await prisma.thumbnailImage.findMany({
    where: { conceptId: { in: ids } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapThumbnailImage);
}

export async function toggleThumbnailFavorite(
  id: string
): Promise<ThumbnailImage | null> {
  const prisma = getPrisma();
  if (!prisma) {
    throw Object.assign(new Error("Database required"), { status: 503 });
  }
  const existing = await prisma.thumbnailImage.findUnique({ where: { id } });
  if (!existing) return null;
  const row = await prisma.thumbnailImage.update({
    where: { id },
    data: { favorite: !existing.favorite },
  });
  return mapThumbnailImage(row);
}
