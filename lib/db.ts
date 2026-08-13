import { config as loadEnv } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Prefer project .env over a stale shell DATABASE_URL (e.g. leftover localhost)
loadEnv({ path: ".env", override: true });

const globalForPrisma = globalThis as unknown as {
  __podcastosPrisma?: PrismaClient;
  __podcastosPgPool?: Pool;
  __podcastosPgUrl?: string;
};

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/** Safe connection metadata for debugging (never includes password). */
export function getDatabaseUrlMeta(url = process.env.DATABASE_URL?.trim() || "") {
  try {
    const u = new URL(url);
    return {
      configured: Boolean(url),
      protocol: u.protocol,
      host: u.hostname,
      port: u.port || (u.protocol === "postgresql:" ? "5432" : ""),
      database: u.pathname.replace(/^\//, "").split("?")[0],
      hasPgbouncer: /pgbouncer=true/i.test(url),
      hasSslMode: /sslmode=/i.test(url),
      looksLikePooler:
        u.hostname.includes("pooler.supabase.com") || u.port === "6543",
      looksLikeDirectDb: u.hostname.startsWith("db.") && u.hostname.includes("supabase.co"),
      looksLikeBadPoolerHost:
        /^db\.[^.]+\.pooler\.supabase\.co$/i.test(u.hostname),
    };
  } catch {
    return {
      configured: Boolean(url),
      protocol: null,
      host: null,
      port: null,
      database: null,
      hasPgbouncer: false,
      hasSslMode: false,
      looksLikePooler: false,
      looksLikeDirectDb: false,
      looksLikeBadPoolerHost: false,
      parseError: true,
    };
  }
}

/**
 * Normalize Supabase URLs for serverless (Vercel):
 * - force SSL
 * - add pgbouncer=true for transaction pooler (:6543)
 */
export function normalizeDatabaseUrl(raw: string): string {
  let url = raw.trim();
  if (!url) return url;
  const meta = getDatabaseUrlMeta(url);
  const isSupabase =
    Boolean(meta.host?.includes("supabase.co")) ||
    Boolean(meta.host?.includes("supabase.com"));
  if (!isSupabase) return url;

  if (!meta.hasSslMode) {
    url += url.includes("?") ? "&" : "?";
    url += "sslmode=require";
  }
  if (meta.looksLikePooler && !meta.hasPgbouncer) {
    url += url.includes("?") ? "&" : "?";
    url += "pgbouncer=true";
  }
  return url;
}

function isStalePrismaClient(client: PrismaClient) {
  const delegate = (
    client as unknown as {
      thumbnailConcept?: { findMany?: unknown };
      youTubeComment?: { findMany?: unknown };
      audienceInsight?: { findUnique?: unknown };
    }
  );
  if (typeof delegate.thumbnailConcept?.findMany !== "function") return true;
  if (typeof delegate.youTubeComment?.findMany !== "function") return true;
  if (typeof delegate.audienceInsight?.findUnique !== "function") return true;
  return false;
}

export function getPrisma(): PrismaClient | null {
  if (!isDatabaseConfigured()) return null;

  const rawUrl = process.env.DATABASE_URL!.trim();
  const connectionString = normalizeDatabaseUrl(rawUrl);
  const meta = getDatabaseUrlMeta(connectionString);

  // Recreate client/pool if URL changed or models are missing after schema updates
  if (
    globalForPrisma.__podcastosPrisma &&
    (isStalePrismaClient(globalForPrisma.__podcastosPrisma) ||
      globalForPrisma.__podcastosPgUrl !== connectionString)
  ) {
    globalForPrisma.__podcastosPrisma = undefined;
    globalForPrisma.__podcastosPgPool = undefined;
    globalForPrisma.__podcastosPgUrl = undefined;
  }

  if (!globalForPrisma.__podcastosPrisma) {
    try {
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
          hypothesisId: "A",
          location: "lib/db.ts:getPrisma-connect",
          message: "Creating Prisma pool",
          data: {
            ...meta,
            vercel: Boolean(process.env.VERCEL),
            warnDirectOnVercel: Boolean(process.env.VERCEL) && meta.looksLikeDirectDb,
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      console.info("[db] creating pool", {
        ...meta,
        vercel: Boolean(process.env.VERCEL),
        warnDirectOnVercel: Boolean(process.env.VERCEL) && meta.looksLikeDirectDb,
      });

      if (meta.looksLikeBadPoolerHost) {
        console.error(
          "[db] Invalid Supabase pooler host. Use aws-0-<region>.pooler.supabase.com (from Supabase dashboard → Connection pooling), not db.<ref>.pooler.supabase.co"
        );
      }
      if (process.env.VERCEL && meta.looksLikeDirectDb && !meta.looksLikeBadPoolerHost) {
        console.error(
          "[db] Vercel cannot reliably reach Supabase direct host db.*.supabase.co:5432. Use the Connection pooler URI (*.pooler.supabase.com:6543) in DATABASE_URL."
        );
      }

      const pool = new Pool({
        connectionString,
        connectionTimeoutMillis: 15_000,
        ssl:
          meta.looksLikeDirectDb || meta.looksLikePooler || meta.hasSslMode
            ? { rejectUnauthorized: false }
            : undefined,
      });
      globalForPrisma.__podcastosPgPool = pool;
      globalForPrisma.__podcastosPgUrl = connectionString;
      const adapter = new PrismaPg(pool);
      const client = new PrismaClient({ adapter });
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
          location: "lib/db.ts:getPrisma",
          message: "Prisma client created; stale check",
          data: {
            hasThumbnailConcept:
              typeof (client as unknown as { thumbnailConcept?: { findMany?: unknown } })
                .thumbnailConcept?.findMany === "function",
            hasYouTubeComment:
              typeof (client as unknown as { youTubeComment?: { findMany?: unknown } })
                .youTubeComment?.findMany === "function",
            hasAudienceInsight:
              typeof (client as unknown as { audienceInsight?: { findUnique?: unknown } })
                .audienceInsight?.findUnique === "function",
            isStale: isStalePrismaClient(client),
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      if (isStalePrismaClient(client)) {
        return null;
      }
      globalForPrisma.__podcastosPrisma = client;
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
          hypothesisId: "C",
          location: "lib/db.ts:getPrisma-catch",
          message: "Prisma client create failed",
          data: {
            error: err instanceof Error ? err.message : String(err),
            meta: getDatabaseUrlMeta(connectionString),
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      console.error("[db] prisma create failed", err);
      return null;
    }
  }
  return globalForPrisma.__podcastosPrisma;
}
