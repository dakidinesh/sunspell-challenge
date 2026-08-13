import { NextResponse } from "next/server";
import { disconnect } from "@/lib/services/youtubeService";

export async function POST() {
  try {
    await disconnect();
    return NextResponse.json({ ok: true, connected: false });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to disconnect YouTube.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
