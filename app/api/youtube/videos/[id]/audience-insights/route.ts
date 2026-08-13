import { NextRequest, NextResponse } from "next/server";
import { getAudienceInsight } from "@/lib/services/audienceInsightService";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ error: "Missing video id" }, { status: 400 });
    }
    const insight = await getAudienceInsight(id);
    if (!insight) {
      return NextResponse.json(
        { error: "No audience insights generated yet." },
        { status: 404 }
      );
    }
    return NextResponse.json({ insight });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load audience insights";
    const status = (err as Error & { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
