"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { demoUser } from "@/lib/demo/data";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { Panel, RevealItem, StaggerReveal } from "@/components/app/panel";

function SettingsInner() {
  const search = useSearchParams();
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [loadingYt, setLoadingYt] = useState(true);
  const [busy, setBusy] = useState(false);

  const refreshStatus = () => {
    setLoadingYt(true);
    fetch("/api/youtube/status")
      .then((r) => r.json())
      .then((d) => setYoutubeConnected(Boolean(d.connected)))
      .finally(() => setLoadingYt(false));
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  useEffect(() => {
    const yt = search.get("youtube");
    if (!yt) return;
    if (yt === "connected") {
      toast.success("YouTube connected");
      setYoutubeConnected(true);
    } else if (yt === "error") {
      toast.error(search.get("message") || "Google authorization failed");
    }
    const params = new URLSearchParams(search.toString());
    params.delete("youtube");
    params.delete("message");
    const qs = params.toString();
    window.history.replaceState({}, "", `/settings${qs ? `?${qs}` : ""}`);
  }, [search]);

  async function disconnectYoutube() {
    setBusy(true);
    try {
      const res = await fetch("/api/youtube/disconnect", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Disconnect failed");
      setYoutubeConnected(false);
      toast.success("YouTube disconnected");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Disconnect failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title="Settings" description="Profile, workspace, and integrations." />

      <StaggerReveal className="space-y-5">
        <RevealItem>
          <Panel glow className="space-y-4 p-6">
            <h2 className="font-display font-semibold text-foreground">Profile</h2>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Name</Label>
              <Input defaultValue={demoUser.name} />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">Email</Label>
              <Input defaultValue={demoUser.email} />
            </div>
            <Button className="bg-foreground text-background hover:bg-foreground/90">
              Save changes
            </Button>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="space-y-4 p-6">
            <h2 className="font-display font-semibold text-foreground">Plan</h2>
            <div className="rounded-lg border border-illustration/25 bg-illustration/8 p-4">
              <p className="text-sm capitalize text-muted-foreground">
                Current plan: <strong className="text-foreground">{demoUser.plan}</strong>
              </p>
            </div>
            <Button variant="outline">Manage billing</Button>
          </Panel>
        </RevealItem>

        <RevealItem>
          <Panel className="space-y-1 p-6">
            <h2 className="mb-3 font-display font-semibold text-foreground">
              Integrations
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 transition hover:bg-muted/60">
              <div>
                <p className="text-sm text-foreground/80">YouTube</p>
                <p className="text-xs text-muted-foreground">
                  {loadingYt
                    ? "Checking connection…"
                    : youtubeConnected
                      ? "Connected — upload exported clips from AI Clips"
                      : "Connect Google to upload clips"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {youtubeConnected ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void disconnectYoutube()}
                  >
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={busy || loadingYt}
                    render={
                      <a href="/api/youtube/auth?returnTo=%2Fsettings" />
                    }
                    className="bg-foreground text-background hover:bg-foreground/90"
                  >
                    Connect
                  </Button>
                )}
              </div>
            </div>

            {["Spotify", "Apple Podcasts", "OpenAI", "UploadThing"].map(
              (name) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-lg px-2 py-3 transition hover:bg-muted/60"
                >
                  <span className="text-sm text-foreground/80">{name}</span>
                  <Switch defaultChecked={name === "OpenAI"} />
                </div>
              )
            )}
          </Panel>
        </RevealItem>
      </StaggerReveal>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl p-10 text-sm text-muted-foreground">
          Loading settings…
        </div>
      }
    >
      <SettingsInner />
    </Suspense>
  );
}
