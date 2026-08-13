import { NextRequest, NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/services/youtubeService";

function safeReturnTo(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/clips";
  return raw;
}

export async function GET(req: NextRequest) {
  try {
    const returnTo = safeReturnTo(req.nextUrl.searchParams.get("returnTo"));
    const state = Buffer.from(JSON.stringify({ returnTo }), "utf8").toString(
      "base64url"
    );
    const url = getAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth setup failed";
    return NextResponse.redirect(
      new URL(
        `/settings?youtube=error&message=${encodeURIComponent(message)}`,
        req.nextUrl.origin
      )
    );
  }
}
