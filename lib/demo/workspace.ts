import type { PrismaClient } from "@prisma/client";

export const DEFAULT_USER_ID = "user_workspace";
export const DEFAULT_PROJECT_ID = "proj_1";

/** Ensure FK targets exist for uploads (single-tenant workspace). */
export async function ensureDefaultWorkspace(prisma: PrismaClient) {
  try {
    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      create: {
        id: DEFAULT_USER_ID,
        email: "workspace@podcastos.local",
        name: "PodcastOS Workspace",
        plan: "pro",
      },
      update: {},
    });

    await prisma.project.upsert({
      where: { id: DEFAULT_PROJECT_ID },
      create: {
        id: DEFAULT_PROJECT_ID,
        name: "Default Project",
        description: "Workspace project",
        coverGradient: "from-violet-600 to-indigo-500",
        userId: DEFAULT_USER_ID,
      },
      update: {},
    });
  } catch (err) {
    // #region agent log
    const { getDatabaseUrlMeta } = await import("@/lib/db");
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "pre-fix",
        hypothesisId: "A",
        location: "lib/demo/workspace.ts:ensureDefaultWorkspace",
        message: "Workspace upsert failed",
        data: {
          error: err instanceof Error ? err.message.slice(0, 400) : String(err).slice(0, 400),
          meta: getDatabaseUrlMeta(),
          vercel: Boolean(process.env.VERCEL),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    console.error("[db] ensureDefaultWorkspace failed", {
      error: err instanceof Error ? err.message : String(err),
      meta: getDatabaseUrlMeta(),
    });
    throw err;
  }
}
