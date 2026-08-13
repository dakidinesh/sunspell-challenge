import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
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
      location: "app/(app)/layout.tsx",
      message: "AppLayout render succeeded",
      data: { ok: true },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  return <AppShell>{children}</AppShell>;
}
