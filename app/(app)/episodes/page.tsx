"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
import { Panel, RevealItem, StaggerReveal } from "@/components/app/panel";
import { EpisodeThumb } from "@/components/app/list-thumb";
import type { Episode } from "@/types";

export default function EpisodesPage() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);

  useEffect(() => {
    fetch("/api/episodes")
      .then((r) => r.json())
      .then((d) => setEpisodes(d.episodes ?? []));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Episodes" description="All episodes across your projects." />

      {episodes.length === 0 ? (
        <Panel className="border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">No episodes yet. Upload your first one.</p>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <StaggerReveal className="divide-y divide-border/70">
            {episodes.map((ep) => (
              <RevealItem key={ep.id}>
                <Link
                  href={`/episodes/${ep.id}`}
                  className="group flex items-center gap-4 px-4 py-3.5 transition hover:bg-illustration/5 sm:px-5"
                >
                  <EpisodeThumb
                    gradient={ep.thumbnailGradient}
                    mediaType={ep.mediaType}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground group-hover:text-illustration">
                      {ep.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary" className="capitalize">
                        {ep.status}
                      </Badge>
                      <span className="capitalize">{ep.mediaType}</span>
                      <span className="tabular-nums">
                        {ep.downloads.toLocaleString()} downloads
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/40 transition group-hover:text-illustration" />
                </Link>
              </RevealItem>
            ))}
          </StaggerReveal>
        </Panel>
      )}
    </div>
  );
}
