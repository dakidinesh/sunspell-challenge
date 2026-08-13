import { OpenAIImageProvider } from "@/lib/thumbnails/openaiImageProvider";

export type ImageGenerationSize = "1280x720" | "1536x1024";

export type GeneratedImage = {
  bytes: Buffer;
  revisedPrompt?: string;
};

export interface ImageGenerationProvider {
  generate(input: {
    prompt: string;
    size: ImageGenerationSize;
    n: number;
  }): Promise<GeneratedImage[]>;
}

export function getImageGenerationProvider(): ImageGenerationProvider {
  const kind = (process.env.IMAGE_GENERATION_PROVIDER || "openai").toLowerCase();
  if (kind === "openai") {
    return new OpenAIImageProvider();
  }
  throw new Error(`Unsupported IMAGE_GENERATION_PROVIDER: ${kind}`);
}
