"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { demoProjects } from "@/lib/demo/data";
import { PageHeader } from "@/components/app/page-header";
import { Panel, RevealItem, StaggerReveal } from "@/components/app/panel";
import { ProjectThumb } from "@/components/app/list-thumb";

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Projects" description="Shows and workspaces you manage." />

      <Panel className="overflow-hidden">
        <StaggerReveal className="divide-y divide-border/70">
          {demoProjects.map((p) => (
            <RevealItem key={p.id}>
              <Link
                href="/episodes"
                className="group flex items-center gap-4 px-4 py-4 transition hover:bg-illustration/5 sm:px-5"
              >
                <ProjectThumb name={p.name} gradient={p.coverGradient} />
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold text-foreground group-hover:text-illustration">
                    {p.name}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {p.description}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground/80">
                    {p.episodeCount} episodes · {p.storageUsedGb} GB
                  </p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/40 transition group-hover:text-illustration" />
              </Link>
            </RevealItem>
          ))}
        </StaggerReveal>
      </Panel>
    </div>
  );
}
