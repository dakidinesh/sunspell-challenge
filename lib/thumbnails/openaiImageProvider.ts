import OpenAI from "openai";
import type {
  GeneratedImage,
  ImageGenerationProvider,
  ImageGenerationSize,
} from "@/lib/thumbnails/imageGenerationProvider";

function mapOpenAIImageError(err: unknown): Error {
  const anyErr = err as {
    status?: number;
    code?: string;
    message?: string;
    error?: { message?: string; code?: string; type?: string };
  };
  const raw =
    anyErr.error?.message ||
    anyErr.message ||
    (err instanceof Error ? err.message : String(err));
  const lower = raw.toLowerCase();
  const status = anyErr.status;
  const code = anyErr.error?.code || anyErr.code || "";

  let message = raw;
  if (
    /billing|quota|insufficient_quota|payment|hard limit/i.test(lower) ||
    code === "insufficient_quota"
  ) {
    message =
      "OpenAI image generation failed: billing or quota issue. Check your OpenAI plan and usage limits.";
  } else if (/organization.*verif|verify.*organiz/i.test(lower)) {
    message =
      "OpenAI image generation requires an organization verification. Verify your org in the OpenAI dashboard.";
  } else if (
    /content.?policy|safety|rejected|moderation/i.test(lower) ||
    code === "content_policy_violation"
  ) {
    message =
      "OpenAI blocked this thumbnail prompt (safety filter). Edit the concept text/visuals and try again.";
  } else if (
    /model.*not.*found|does not exist|invalid model|not available/i.test(lower)
  ) {
    message =
      "Your OpenAI account cannot use this image model. Enable Images / DALL·E access in the OpenAI dashboard.";
  } else if (/api key|unauthorized|401/i.test(lower) || status === 401) {
    message = "OpenAI API key is missing or invalid for image generation.";
  } else {
    message = `OpenAI image generation failed: ${raw}`;
  }

  const out = new Error(message);
  (out as Error & { status?: number }).status = 502;
  (out as Error & { cause?: unknown }).cause = err;
  return out;
}

function isModelUnavailableError(err: unknown) {
  const msg =
    err instanceof Error
      ? err.message
      : String((err as { message?: string })?.message ?? err);
  return /model.*not.*found|does not exist|invalid model|not available|unknown model|gpt-image/i.test(
    msg
  );
}

async function bytesFromImageResult(item: {
  b64_json?: string | null;
  url?: string | null;
  revised_prompt?: string | null;
}): Promise<GeneratedImage> {
  if (item.b64_json) {
    return {
      bytes: Buffer.from(item.b64_json, "base64"),
      revisedPrompt: item.revised_prompt ?? undefined,
    };
  }
  if (item.url) {
    const fetched = await fetch(item.url);
    if (!fetched.ok) {
      throw new Error(`Failed to download generated image (${fetched.status})`);
    }
    return {
      bytes: Buffer.from(await fetched.arrayBuffer()),
      revisedPrompt: item.revised_prompt ?? undefined,
    };
  }
  throw new Error("Image generation returned no image data.");
}

async function generateOneGptImage(
  openai: OpenAI,
  prompt: string
): Promise<GeneratedImage> {
  const res = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1536x1024",
  });
  const item = res.data?.[0];
  if (!item) throw new Error("Image generation returned no image data.");
  return bytesFromImageResult(item);
}

async function generateOneDalle(
  openai: OpenAI,
  prompt: string
): Promise<GeneratedImage> {
  const res = await openai.images.generate({
    model: "dall-e-3",
    prompt,
    size: "1792x1024",
    n: 1,
  });
  const item = res.data?.[0];
  if (!item) throw new Error("Image generation returned no image data.");
  return bytesFromImageResult(item);
}

/** OpenAI Images with gpt-image-1 first, DALL·E 3 fallback. */
export class OpenAIImageProvider implements ImageGenerationProvider {
  async generate(input: {
    prompt: string;
    size: ImageGenerationSize;
    n: number;
  }): Promise<GeneratedImage[]> {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required for image generation.");
    }
    const openai = new OpenAI({ apiKey });
    void input.size;

    const results: GeneratedImage[] = [];
    let useDalle = false;

    for (let i = 0; i < input.n; i++) {
      const prompt = `${input.prompt}\n\nVariation ${i + 1} of ${input.n}. Keep 16:9 YouTube thumbnail composition, bold readable type.`;
      try {
        if (!useDalle) {
          try {
            results.push(await generateOneGptImage(openai, prompt));
            continue;
          } catch (err) {
            if (i === 0 && isModelUnavailableError(err)) {
              useDalle = true;
            } else if (i === 0) {
              // First failure on gpt-image-1: try DALL·E once before giving up
              useDalle = true;
            } else {
              throw mapOpenAIImageError(err);
            }
          }
        }
        results.push(await generateOneDalle(openai, prompt));
      } catch (err) {
        throw mapOpenAIImageError(err);
      }
    }

    return results;
  }
}
