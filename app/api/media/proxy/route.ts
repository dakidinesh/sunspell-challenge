import { NextResponse } from "next/server";
import { isR2Configured } from "@/lib/storage/r2";

/**
 * Proxy episode media for browser FFmpeg.wasm (avoids R2 CORS issues).
 * Only allows URLs under CF_R2_PUBLIC_BASE_URL.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("url");
  if (!raw) {
    return NextResponse.json({ error: "Missing url." }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return NextResponse.json({ error: "Invalid url." }, { status: 400 });
  }

  const base = process.env.CF_R2_PUBLIC_BASE_URL?.trim()?.replace(/\/$/, "");
  if (!base || !isR2Configured()) {
    return NextResponse.json(
      { error: "R2 is not configured." },
      { status: 503 }
    );
  }

  if (!raw.startsWith(`${base}/`) && raw !== base) {
    return NextResponse.json(
      { error: "URL is not an allowed R2 media URL." },
      { status: 403 }
    );
  }

  try {
    const upstream = await fetch(target.toString());
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream fetch failed (${upstream.status}).` },
        { status: 502 }
      );
    }
    const contentType = upstream.headers.get("content-type") || "video/mp4";
    const body = upstream.body;
    if (!body) {
      const buf = Buffer.from(await upstream.arrayBuffer());
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "private, max-age=60",
        },
      });
    }
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to proxy media.",
      },
      { status: 502 }
    );
  }
}
