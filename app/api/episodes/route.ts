import { NextResponse } from "next/server";
import { getEpisode, listEpisodes } from "@/lib/demo/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  // #region agent log
  fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "0936d9",
    },
    body: JSON.stringify({
      sessionId: "0936d9",
      runId: "post-fix",
      hypothesisId: "C",
      location: "app/api/episodes/route.ts:GET",
      message: "episodes API entered",
      data: { id },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  try {
    if (id) {
      const episode = await getEpisode(id);
      if (!episode) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      // #region agent log
      fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "0936d9",
        },
        body: JSON.stringify({
          sessionId: "0936d9",
          runId: "post-fix",
          hypothesisId: "C",
          location: "app/api/episodes/route.ts:GET",
          message: "episodes API single ok",
          data: { id, found: true },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      return NextResponse.json({ episode });
    }
    const episodes = await listEpisodes();
    // #region agent log
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "post-fix",
        hypothesisId: "C",
        location: "app/api/episodes/route.ts:GET",
        message: "episodes API list ok",
        data: { count: episodes.length },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    return NextResponse.json({ episodes });
  } catch (err) {
    // #region agent log
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "post-fix",
        hypothesisId: "D",
        location: "app/api/episodes/route.ts:GET",
        message: "episodes API threw",
        data: { error: err instanceof Error ? err.message : String(err) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    throw err;
  }
}
