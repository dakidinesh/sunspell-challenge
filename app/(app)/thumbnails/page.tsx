"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Download,
  Heart,
  ImageIcon,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { WaveformBars } from "@/components/app/workspace-atmosphere";
import { easeOut } from "@/components/marketing/motion";
import { cn } from "@/lib/utils";
import type {
  Clip,
  Episode,
  ThumbnailConcept,
  ThumbnailImage,
  ThumbnailSourceType,
} from "@/types";

const CONCEPT_STAGES = [
  "Analyzing transcript…",
  "Finding high-converting ideas…",
  "Designing thumbnail concepts…",
  "Ranking concepts…",
];

const IMAGE_STAGES = [
  "Creating thumbnail…",
  "Applying cinematic lighting…",
  "Rendering variation 1…",
  "Rendering variation 2…",
  "Rendering variation 3…",
  "Rendering variation 4…",
];

export default function ThumbnailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
          Loading Thumbnail Studio…
        </div>
      }
    >
      <ThumbnailsInner />
    </Suspense>
  );
}

function ThumbnailsInner() {
  const router = useRouter();
  const search = useSearchParams();
  const reduce = useReducedMotion();

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [sourceType, setSourceType] = useState<ThumbnailSourceType>(
    search.get("clip") ? "clip" : "episode"
  );
  const [episodeId, setEpisodeId] = useState(search.get("episode") || "");
  const [clipId, setClipId] = useState(search.get("clip") || "");

  const [concepts, setConcepts] = useState<ThumbnailConcept[]>([]);
  const [images, setImages] = useState<ThumbnailImage[]>([]);
  const [conceptsLoading, setConceptsLoading] = useState(false);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [editConcept, setEditConcept] = useState<ThumbnailConcept | null>(null);

  useEffect(() => {
    fetch("/api/episodes")
      .then((r) => r.json())
      .then((d) => {
        const list: Episode[] = d.episodes ?? [];
        setEpisodes(list);
        if (!search.get("episode") && !search.get("clip") && list[0]) {
          setEpisodeId(list[0].id);
        }
      });
    fetch("/api/clips/exported")
      .then((r) => r.json())
      .then((d) => setClips(d.clips ?? []))
      .catch(() => setClips([]));
  }, [search]);

  useEffect(() => {
    const ep = search.get("episode");
    const cl = search.get("clip");
    if (cl) {
      setSourceType("clip");
      setClipId(cl);
    } else if (ep) {
      setSourceType("episode");
      setEpisodeId(ep);
    }
  }, [search]);

  const sourceQuery = useMemo(() => {
    if (sourceType === "clip") {
      return clipId
        ? `sourceType=clip&clipId=${encodeURIComponent(clipId)}`
        : null;
    }
    return episodeId
      ? `sourceType=episode&episodeId=${encodeURIComponent(episodeId)}`
      : null;
  }, [sourceType, episodeId, clipId]);

  const loadSaved = useCallback(async () => {
    if (!sourceQuery) {
      setConcepts([]);
      setImages([]);
      return;
    }
    const [cRes, iRes] = await Promise.all([
      fetch(`/api/thumbnails/concepts?${sourceQuery}`),
      fetch(`/api/thumbnails?${sourceQuery}`),
    ]);
    const cData = await cRes.json();
    const iData = await iRes.json();
    setConcepts(cData.concepts ?? []);
    setImages(iData.images ?? []);
  }, [sourceQuery]);

  useEffect(() => {
    void loadSaved();
  }, [loadSaved]);

  useEffect(() => {
    if (!conceptsLoading && !imagesLoading) return;
    const stages = conceptsLoading ? CONCEPT_STAGES : IMAGE_STAGES;
    setStageIndex(0);
    const t = setInterval(() => {
      setStageIndex((i) => (i + 1) % stages.length);
    }, 1600);
    return () => clearInterval(t);
  }, [conceptsLoading, imagesLoading]);

  async function generateConcepts() {
    if (sourceType === "episode" && !episodeId) {
      toast.error("Select an episode");
      return;
    }
    if (sourceType === "clip" && !clipId) {
      toast.error("Select a clip");
      return;
    }
    setConceptsLoading(true);
    try {
      const res = await fetch("/api/thumbnails/concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType,
          episodeId: sourceType === "episode" ? episodeId : undefined,
          clipId: sourceType === "clip" ? clipId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate concepts");
      setConcepts(data.concepts ?? []);
      toast.success("Thumbnail concepts ready");
      await loadSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setConceptsLoading(false);
    }
  }

  async function generateImages(conceptId: string) {
    setImagesLoading(true);
    try {
      const res = await fetch(
        `/api/thumbnail-concepts/${encodeURIComponent(conceptId)}/generate-images`,
        { method: "POST" }
      );
      let data: { error?: string; images?: ThumbnailImage[] } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        throw new Error(
          data.error ||
            `Image generation failed (${res.status}). Check OpenAI Images access and R2 config.`
        );
      }
      toast.success(
        `${data.images?.length ?? 4} thumbnail variations ready`
      );
      await loadSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image generation failed", {
        duration: 8000,
      });
    } finally {
      setImagesLoading(false);
    }
  }

  async function saveConceptEdit() {
    if (!editConcept) return;
    try {
      const res = await fetch(
        `/api/thumbnail-concepts/${encodeURIComponent(editConcept.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conceptTitle: editConcept.conceptTitle,
            thumbnailText: editConcept.thumbnailText,
            visualDescription: editConcept.visualDescription,
            emotion: editConcept.emotion,
            facialExpression: editConcept.facialExpression,
            backgroundIdea: editConcept.backgroundIdea,
            colorPalette: editConcept.colorPalette,
            whyItWorks: editConcept.whyItWorks,
            targetAudience: editConcept.targetAudience,
            ctrPrediction: editConcept.ctrPrediction,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setConcepts((prev) =>
        prev.map((c) => (c.id === data.concept.id ? data.concept : c))
      );
      setEditConcept(null);
      toast.success("Concept updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    }
  }

  async function toggleFavorite(id: string) {
    const res = await fetch(`/api/thumbnails/${encodeURIComponent(id)}/favorite`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed");
      return;
    }
    setImages((prev) =>
      prev.map((img) => (img.id === data.image.id ? data.image : img))
    );
  }

  async function uploadToYoutube(id: string) {
    try {
      const res = await fetch(`/api/thumbnails/${encodeURIComponent(id)}/youtube`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      toast.success("Thumbnail set on YouTube");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "YouTube upload failed");
    }
  }

  const stageLabel = conceptsLoading
    ? CONCEPT_STAGES[stageIndex]
    : imagesLoading
      ? IMAGE_STAGES[stageIndex]
      : null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Thumbnail Studio"
        description="Turn episode and clip moments into high-CTR YouTube thumbnails."
        action={<WaveformBars className="hidden md:flex" bars={8} />}
      />

      <Panel className="p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={sourceType === "episode" ? "default" : "outline"}
            className={
              sourceType === "episode"
                ? "bg-foreground text-background hover:bg-foreground/90"
                : undefined
            }
            onClick={() => setSourceType("episode")}
          >
            Original video
          </Button>
          <Button
            type="button"
            variant={sourceType === "clip" ? "default" : "outline"}
            className={
              sourceType === "clip"
                ? "bg-foreground text-background hover:bg-foreground/90"
                : undefined
            }
            onClick={() => setSourceType("clip")}
          >
            Viral clip
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          {sourceType === "episode" ? (
            <select
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              value={episodeId}
              onChange={(e) => {
                setEpisodeId(e.target.value);
                router.replace(`/thumbnails?episode=${encodeURIComponent(e.target.value)}`);
              }}
            >
              <option value="">Select episode…</option>
              {episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.title}
                </option>
              ))}
            </select>
          ) : (
            <select
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              value={clipId}
              onChange={(e) => {
                setClipId(e.target.value);
                router.replace(`/thumbnails?clip=${encodeURIComponent(e.target.value)}`);
              }}
            >
              <option value="">Select exported clip…</option>
              {clips.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.youtubeTitle || c.title}
                </option>
              ))}
            </select>
          )}
          <Button
            onClick={() => void generateConcepts()}
            disabled={conceptsLoading || imagesLoading}
            className="bg-foreground text-background hover:bg-foreground/90"
          >
            {conceptsLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            Generate concepts
          </Button>
        </div>
      </Panel>

      <AnimatePresence mode="wait">
        {stageLabel ? (
          <motion.div
            key={stageLabel}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: easeOut }}
          >
            <Panel className="flex items-center gap-3 p-5">
              <WaveformBars bars={10} />
              <p className="text-sm text-muted-foreground">{stageLabel}</p>
            </Panel>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Concepts
            </h2>
            <p className="text-xs text-muted-foreground">
              Pick a direction, edit details, then generate four 16:9 images.
            </p>
          </div>
          <Badge variant="secondary">{concepts.length} concepts</Badge>
        </div>

        {concepts.length === 0 && !conceptsLoading ? (
          <Panel className="flex flex-col items-center gap-3 py-16 text-center">
            <ImageIcon className="size-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Generate concepts for an episode or clip to get started.
            </p>
          </Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {concepts.map((c, i) => (
              <motion.div
                key={c.id}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.35, ease: easeOut }}
              >
                <Panel className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-semibold text-foreground">
                        {c.conceptTitle}
                      </p>
                      <p className="mt-1 text-sm font-medium text-illustration">
                        “{c.thumbnailText}”
                      </p>
                    </div>
                    <Badge variant="secondary" className="tabular-nums">
                      CTR {c.ctrPrediction}
                    </Badge>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-illustration to-[hsl(var(--brand-foreground-2))]"
                      style={{ width: `${Math.min(100, c.ctrPrediction)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">Emotion:</span>{" "}
                    {c.emotion}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">Palette:</span>{" "}
                    {c.colorPalette}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {c.whyItWorks}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">Audience:</span>{" "}
                    {c.targetAudience}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      className="bg-foreground text-background hover:bg-foreground/90"
                      disabled={imagesLoading}
                      onClick={() => void generateImages(c.id)}
                    >
                      Generate Images
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditConcept({ ...c })}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                  </div>
                </Panel>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Gallery
            </h2>
            <p className="text-xs text-muted-foreground">
              Download, favorite, regenerate, or push to YouTube when the video is live.
            </p>
          </div>
          <Badge variant="secondary">{images.length} images</Badge>
        </div>

        {images.length === 0 ? (
          <Panel className="py-12 text-center text-sm text-muted-foreground">
            Generated thumbnails will appear here.
          </Panel>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img) => (
              <Panel key={img.id} className="overflow-hidden p-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.imageUrl}
                  alt="Generated thumbnail"
                  className="aspect-video w-full object-cover"
                />
                <div className="flex flex-wrap gap-2 p-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = img.imageUrl;
                      a.download = `thumbnail-${img.id}.png`;
                      a.target = "_blank";
                      a.click();
                    }}
                  >
                    <Download className="size-3.5" />
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void toggleFavorite(img.id)}
                    className={cn(img.favorite && "border-illustration/40 text-illustration")}
                  >
                    <Heart
                      className={cn("size-3.5", img.favorite && "fill-current")}
                    />
                    Favorite
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={imagesLoading}
                    onClick={() => void generateImages(img.conceptId)}
                  >
                    <RefreshCw className="size-3.5" />
                    Regenerate
                  </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void uploadToYoutube(img.id)}
                    >
                      <Share2 className="size-3.5" />
                      YouTube
                    </Button>
                </div>
              </Panel>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(editConcept)}
        onOpenChange={(open) => {
          if (!open) setEditConcept(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit concept</DialogTitle>
          </DialogHeader>
          {editConcept ? (
            <div className="space-y-3 py-2">
              {(
                [
                  ["conceptTitle", "Concept title"],
                  ["thumbnailText", "Thumbnail text"],
                  ["emotion", "Emotion"],
                  ["facialExpression", "Facial expression"],
                  ["colorPalette", "Color palette"],
                  ["targetAudience", "Target audience"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={key}>{label}</Label>
                  <Input
                    id={key}
                    value={editConcept[key]}
                    onChange={(e) =>
                      setEditConcept({ ...editConcept, [key]: e.target.value })
                    }
                  />
                </div>
              ))}
              {(
                [
                  ["visualDescription", "Visual description"],
                  ["backgroundIdea", "Background"],
                  ["whyItWorks", "Why it works"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={key}>{label}</Label>
                  <Textarea
                    id={key}
                    rows={3}
                    value={editConcept[key]}
                    onChange={(e) =>
                      setEditConcept({ ...editConcept, [key]: e.target.value })
                    }
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <Label htmlFor="ctr">CTR prediction</Label>
                <Input
                  id="ctr"
                  type="number"
                  min={0}
                  max={100}
                  value={editConcept.ctrPrediction}
                  onChange={(e) =>
                    setEditConcept({
                      ...editConcept,
                      ctrPrediction: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          ) : null}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditConcept(null)}>
              Cancel
            </Button>
            <Button
              className="bg-foreground text-background hover:bg-foreground/90"
              onClick={() => void saveConceptEdit()}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <p className="text-center text-xs text-muted-foreground">
        Tip: open from{" "}
        <Link href="/clips" className="text-illustration underline-offset-2 hover:underline">
          Clips
        </Link>{" "}
        or an{" "}
        <Link href="/episodes" className="text-illustration underline-offset-2 hover:underline">
          episode
        </Link>{" "}
        with Generate Thumbnail.
      </p>
    </div>
  );
}
