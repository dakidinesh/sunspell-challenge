"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FileAudio, FileVideo, Loader2, CheckCircle2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { WaveformBars } from "@/components/app/workspace-atmosphere";
import { cn } from "@/lib/utils";
import type { Episode, MediaType } from "@/types";

type Stage =
  | "select"
  | "uploading"
  | "transcribing"
  | "summarizing"
  | "generating"
  | "done";

const STAGE_BANDS: Record<
  Exclude<Stage, "select" | "done">,
  { min: number; max: number; label: string }
> = {
  uploading: { min: 5, max: 22, label: "Uploading media…" },
  transcribing: { min: 22, max: 55, label: "Transcribing episode…" },
  summarizing: { min: 55, max: 72, label: "Generating summary…" },
  generating: { min: 72, max: 94, label: "Generating AI assets…" },
};

export default function UploadPage() {
  const router = useRouter();
  const [mediaType, setMediaType] = useState<MediaType>("video");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("select");
  const [progress, setProgress] = useState(0);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function clearTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  function startBandTick(bandMax: number) {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= bandMax) return p;
        const step = Math.max(0.4, (bandMax - p) * 0.08);
        return Math.min(bandMax, Math.round((p + step) * 10) / 10);
      });
    }, 200);
  }

  function enterStage(next: Exclude<Stage, "select" | "done">) {
    const band = STAGE_BANDS[next];
    setStage(next);
    setProgress((p) => Math.max(p, band.min));
    startBandTick(band.max);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose a video or audio file to upload.");
      return;
    }
    setError(null);
    clearTimers();
    enterStage("uploading");

    timersRef.current.push(
      setTimeout(() => enterStage("transcribing"), 400)
    );
    timersRef.current.push(
      setTimeout(() => enterStage("summarizing"), 2800)
    );
    timersRef.current.push(
      setTimeout(() => enterStage("generating"), 5000)
    );

    const episodeTitle =
      title.trim() || file.name.replace(/\.[^.]+$/, "") || "Untitled episode";

    try {
      const data = await uploadViaR2OrFallback(file, episodeTitle, mediaType);

      clearTimers();
      setProgress(100);
      setStage("done");
      setEpisode(data.episode);
    } catch (err) {
      clearTimers();
      const message = err instanceof Error ? err.message : "Something went wrong";
      if (
        /FUNCTION_PAYLOAD_TOO_LARGE|Request Entity Too Large/i.test(message)
      ) {
        setError(
          "File is too large for the server upload path. Configure Cloudflare R2 and CORS so the browser can upload directly."
        );
      } else {
        setError(message);
      }
      setStage("select");
      setProgress(0);
    }
  }

  async function uploadViaR2OrFallback(
    mediaFile: File,
    episodeTitle: string,
    type: MediaType
  ): Promise<{ episode: Episode }> {
    const presignRes = await fetch("/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: episodeTitle,
        mediaType: type,
        fileName: mediaFile.name,
        contentType: mediaFile.type || "application/octet-stream",
      }),
    });
    const presignText = await presignRes.text();
    let presign: {
      episodeId?: string;
      uploadUrl?: string;
      mediaUrl?: string;
      fileName?: string;
      title?: string;
      mediaType?: MediaType;
      error?: string;
      code?: string;
    } = {};
    try {
      presign = presignText ? JSON.parse(presignText) : {};
    } catch {
      throw new Error(
        presignText.trim().slice(0, 180) ||
          `Presign failed (HTTP ${presignRes.status})`
      );
    }

    // No R2 → local/small multipart fallback
    if (presignRes.status === 503 || presign.code === "R2_NOT_CONFIGURED") {
      return uploadMultipartFallback(mediaFile, episodeTitle, type);
    }

    if (!presignRes.ok) {
      throw new Error(presign.error || "Failed to prepare upload");
    }
    if (!presign.episodeId || !presign.uploadUrl || !presign.mediaUrl) {
      throw new Error("Presign response missing upload URL");
    }

    const putRes = await fetch(presign.uploadUrl, {
      method: "PUT",
      body: mediaFile,
      headers: {
        "Content-Type": mediaFile.type || "application/octet-stream",
      },
    });
    if (!putRes.ok) {
      const putBody = await putRes.text().catch(() => "");
      throw new Error(
        putBody.trim().slice(0, 180) ||
          `Direct upload to storage failed (HTTP ${putRes.status}). Check R2 CORS for your domain.`
      );
    }

    enterStage("transcribing");
    const processRes = await fetch("/api/upload/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        episodeId: presign.episodeId,
        title: presign.title || episodeTitle,
        mediaType: presign.mediaType || type,
        fileName: presign.fileName || mediaFile.name,
        mediaUrl: presign.mediaUrl,
      }),
    });
    const processText = await processRes.text();
    let processData: { episode?: Episode; error?: string } = {};
    try {
      processData = processText ? JSON.parse(processText) : {};
    } catch {
      throw new Error(
        processText.trim().slice(0, 180) ||
          `Processing failed (HTTP ${processRes.status})`
      );
    }
    if (!processRes.ok) {
      throw new Error(processData.error || "Upload processing failed");
    }
    if (!processData.episode) {
      throw new Error("Upload succeeded but no episode was returned");
    }
    return { episode: processData.episode };
  }

  async function uploadMultipartFallback(
    mediaFile: File,
    episodeTitle: string,
    type: MediaType
  ): Promise<{ episode: Episode }> {
    const form = new FormData();
    form.set("title", episodeTitle);
    form.set("mediaType", type);
    form.set("file", mediaFile);

    const res = await fetch("/api/upload", { method: "POST", body: form });
    const rawText = await res.text();
    let data: { episode?: Episode; error?: string } = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(
        rawText.trim().slice(0, 180) ||
          `Upload failed (HTTP ${res.status}) with a non-JSON response`
      );
    }
    if (!res.ok) throw new Error(data.error || "Upload failed");
    if (!data.episode) {
      throw new Error("Upload succeeded but no episode was returned");
    }
    return { episode: data.episode };
  }

  const accept =
    mediaType === "audio" ? "audio/*" : mediaType === "video" ? "video/*" : "video/*,audio/*";

  const stageLabel =
    stage !== "select" && stage !== "done"
      ? STAGE_BANDS[stage].label
      : "";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title="Upload"
        description="Upload video or audio. We'll transcribe it and generate a summary automatically."
        action={<WaveformBars className="hidden sm:flex" bars={10} />}
      />

      <AnimatePresence mode="wait">
        {stage === "select" ? (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={onSubmit}
            className="space-y-6"
          >
            <Panel glow className="space-y-6 p-6">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "video", label: "Video", icon: FileVideo },
                    { id: "audio", label: "Audio", icon: FileAudio },
                    { id: "show", label: "Show", icon: Upload },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMediaType(t.id)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm transition",
                      mediaType === t.id
                        ? "border-illustration/50 bg-illustration/10 text-foreground"
                        : "border-border text-muted-foreground hover:bg-muted/60"
                    )}
                  >
                    <t.icon className="size-5" />
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <Label htmlFor="title" className="text-muted-foreground">
                  Episode title
                </Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Retention > reach"
                />
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 py-16 transition hover:border-illustration/40 hover:bg-illustration/5">
                <Upload className="size-8 text-muted-foreground" />
                <p className="mt-3 text-sm text-foreground/80">
                  {file ? file.name : "Drop a file or click to browse"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {mediaType === "audio"
                    ? "MP3, WAV, M4A — file required"
                    : "MP4, MOV, WebM — file required"}
                </p>
                <input
                  type="file"
                  className="hidden"
                  accept={accept}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <Button
                type="submit"
                className="w-full bg-foreground text-background hover:bg-foreground/90"
              >
                Upload & process
              </Button>
            </Panel>
          </motion.form>
        ) : stage !== "done" ? (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Panel glow className="p-10 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-illustration/15 animate-breathe">
                <Loader2 className="size-7 animate-spin text-illustration" />
              </div>
              <WaveformBars className="mx-auto mt-6 justify-center" bars={14} />
              <h2 className="mt-6 font-display text-lg font-semibold text-foreground">
                {stageLabel}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                This usually takes a moment. Stay on this page.
              </p>
              <Progress value={progress} className="mx-auto mt-8 h-2 max-w-md" />
              <p className="mt-3 text-xs tabular-nums text-muted-foreground">
                {Math.round(progress)}%
              </p>
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Panel glow className="space-y-6 p-8">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-6 text-illustration" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Processing complete
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Transcript, summary, and AI Studio assets are ready.
                  </p>
                </div>
              </div>

              {episode?.summary ? (
                <div className="rounded-lg border border-border bg-muted/40 p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Summary
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/85">
                    {episode.summary.tldr}
                  </p>
                  <ul className="mt-4 space-y-2">
                    {episode.summary.keyPoints.map((p) => (
                      <li key={p} className="flex gap-2 text-sm text-muted-foreground">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-illustration" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {episode?.transcript ? (
                <div className="rounded-lg border border-border bg-muted/40 p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Transcript
                  </p>
                  <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground/75">
                    {episode.transcript}
                  </pre>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <Button
                  className="bg-foreground text-background hover:bg-foreground/90"
                  onClick={() => episode && router.push(`/episodes/${episode.id}`)}
                >
                  View episode
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setStage("select");
                    setFile(null);
                    setTitle("");
                    setProgress(0);
                    setEpisode(null);
                    setError(null);
                  }}
                >
                  Upload another
                </Button>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
