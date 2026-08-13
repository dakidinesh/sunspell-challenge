"use client";

import { FolderKanban, Mic2, Video } from "lucide-react";
import { cn } from "@/lib/utils";

/** Studio-style list thumb: soft paper plate + monogram, not a raw gradient block. */
export function ProjectThumb({
  name,
  gradient,
  className,
}: {
  name: string;
  gradient: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      className={cn(
        "relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-muted/50",
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 opacity-[0.18] bg-gradient-to-br",
          gradient
        )}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.7),transparent_55%)]" />
      <span className="relative font-display text-sm font-semibold tracking-tight text-foreground">
        {initials || <FolderKanban className="size-4 text-illustration" />}
      </span>
      <span className="absolute bottom-1 right-1 size-1.5 rounded-full bg-illustration/80" />
    </div>
  );
}

/** Episode list thumb: media glyph on a soft gradient plate. */
export function EpisodeThumb({
  gradient,
  mediaType,
  className,
}: {
  gradient: string;
  mediaType: string;
  className?: string;
}) {
  const Icon = mediaType === "video" ? Video : Mic2;

  return (
    <div
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-muted/50",
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 opacity-25 bg-gradient-to-br",
          gradient
        )}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.55),transparent_60%)]" />
      <span className="relative flex size-7 items-center justify-center rounded-lg bg-background/80 text-illustration shadow-sm ring-1 ring-border/60 backdrop-blur-sm">
        <Icon className="size-3.5" />
      </span>
    </div>
  );
}
