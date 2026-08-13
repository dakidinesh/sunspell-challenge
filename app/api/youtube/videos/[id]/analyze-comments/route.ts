import { NextRequest, NextResponse } from "next/server";
import { generateAudienceInsight } from "@/lib/services/audienceInsightService";

export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ error: "Missing video id" }, { status: 400 });
    }
    const insight = await generateAudienceInsight(id);
    return NextResponse.json({ insight });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze comments";
    const status = (err as Error & { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
