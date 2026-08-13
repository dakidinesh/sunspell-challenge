import { NextResponse } from "next/server";
import { getClip } from "@/lib/demo/store";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const clip = await getClip(id);
  if (!clip) {
    return NextResponse.json({ error: "Clip not found." }, { status: 404 });
  }
  return NextResponse.json({ clip });
}
