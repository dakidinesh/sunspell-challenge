import { NextRequest, NextResponse } from "next/server";
import { exchangeCode } from "@/lib/services/youtubeService";

function parseState(state: string | null): string {
  if (!state) return "/clips";
  try {
    const json = JSON.parse(
      Buffer.from(state, "base64url").toString("utf8")
    ) as { returnTo?: string };
    const returnTo = json.returnTo;
    if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      return returnTo;
    }
  } catch {
    // ignore
  }
  return "/clips";
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const error = req.nextUrl.searchParams.get("error");
  const code = req.nextUrl.searchParams.get("code");
  const returnTo = parseState(req.nextUrl.searchParams.get("state"));

  if (error) {
    const dest = new URL(returnTo, origin);
    dest.searchParams.set("youtube", "error");
    dest.searchParams.set(
      "message",
      error === "access_denied"
        ? "Google authorization was denied."
        : `Google OAuth error: ${error}`
    );
    return NextResponse.redirect(dest);
  }

  if (!code) {
    const dest = new URL(returnTo, origin);
    dest.searchParams.set("youtube", "error");
    dest.searchParams.set("message", "Missing authorization code from Google.");
    return NextResponse.redirect(dest);
  }

  try {
    await exchangeCode(code);
    const dest = new URL(returnTo, origin);
    dest.searchParams.set("youtube", "connected");
    return NextResponse.redirect(dest);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to complete Google OAuth.";
    const dest = new URL(returnTo, origin);
    dest.searchParams.set("youtube", "error");
    dest.searchParams.set("message", message);
    return NextResponse.redirect(dest);
  }
}
