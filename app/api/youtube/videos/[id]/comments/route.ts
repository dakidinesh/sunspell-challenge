import { NextRequest, NextResponse } from "next/server";
import { listComments } from "@/lib/services/youtubeCommentService";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ error: "Missing video id" }, { status: 400 });
    }
    const result = await listComments(id);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to list comments";
    const status = (err as Error & { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
