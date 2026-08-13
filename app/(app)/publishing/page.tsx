"use client";

import { CalendarClock, Send } from "lucide-react";
import { demoQueue } from "@/lib/demo/data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { Panel, RevealItem, StaggerReveal } from "@/components/app/panel";

const statusStyles: Record<string, string> = {
  queued: "bg-amber-500/15 text-amber-800",
  scheduled: "bg-[hsl(var(--brand-foreground-2)/0.12)] text-[hsl(var(--brand-foreground-2))]",
  published: "bg-illustration/15 text-illustration",
  failed: "bg-red-500/15 text-red-700",
};

export default function PublishingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Publishing"
        description="Queue and schedule episodes across platforms."
      />

      <StaggerReveal className="space-y-3">
        {demoQueue.map((q) => (
          <RevealItem key={q.id}>
            <Panel className="p-4 transition hover:border-illustration/30 sm:p-5">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-illustration/12 text-illustration">
                  <Send className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{q.episodeTitle}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>{q.platform}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="size-3" />
                      {new Date(q.scheduledAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <Badge
                  className={`border-0 capitalize ${statusStyles[q.status] ?? "bg-muted text-muted-foreground"}`}
                >
                  {q.status}
                </Badge>
                <Button size="sm" variant="ghost" className="text-muted-foreground">
                  Edit
                </Button>
              </div>
            </Panel>
          </RevealItem>
        ))}
      </StaggerReveal>
    </div>
  );
}
