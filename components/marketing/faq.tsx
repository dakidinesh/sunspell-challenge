"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { MaskedHairline, SectionSpine } from "@/components/marketing/section";

const faqGroups = [
  {
    title: "Uploading & transcription",
    items: [
      {
        q: "What happens when I upload a video or audio file?",
        a: "PodcastOS stores your media, automatically transcribes the episode, then generates a structured summary with a TL;DR, key points, and topics — ready on the episode page.",
      },
      {
        q: "Which formats do you support?",
        a: "Common video and audio formats including MP4, MOV, MP3, WAV, and M4A. Upload once and use the transcript across AI Studio outputs.",
      },
      {
        q: "How accurate is transcription?",
        a: "In production mode we use Whisper-class models. Demo mode simulates the pipeline so you can explore the product without API keys.",
      },
    ],
  },
  {
    title: "AI Studio & Strategist",
    items: [
      {
        q: "What can AI Studio generate from my transcript?",
        a: "Show notes, titles, descriptions, SEO keywords, blog posts, social threads, newsletters, YouTube descriptions, hashtags, clip ideas, chapters, and timestamps.",
      },
      {
        q: "What is AI Content Strategist?",
        a: "An original PodcastOS feature that analyzes an episode and returns audience insights, content and virality scores, quotes, titles, publish timing, platforms, sponsors, and next episode ideas.",
      },
      {
        q: "Do you train on my content?",
        a: "No. Your media and transcripts are used to power your workspace outputs — not to train public models.",
      },
    ],
  },
  {
    title: "Publishing & analytics",
    items: [
      {
        q: "Can I publish to multiple platforms?",
        a: "Yes. Queue episodes for YouTube, Spotify, Apple Podcasts, and RSS from the Publishing page, then track performance in Analytics.",
      },
      {
        q: "Will I lose historical analytics if I migrate?",
        a: "PodcastOS is designed to import catalog metadata and keep your workflow continuous. White-glove migration is available on Studio and Enterprise.",
      },
    ],
  },
];

export function FaqSection() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqGroups;
    return faqGroups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) => i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <section className="w-full">
      <SectionSpine>
        <div className="flex flex-col items-center gap-5 px-5 pt-24 pb-12 text-center">
          <h2 className="max-w-2xl text-balance font-display font-semibold text-2xl text-foreground leading-[1.1] tracking-tight md:text-4xl">
            Frequently asked questions
          </h2>
          <p className="max-w-xl text-muted-foreground text-sm">
            Still have questions? Email{" "}
            <a
              href="mailto:support@podcastos.ai"
              className="underline decoration-border underline-offset-2 hover:text-foreground"
            >
              support@podcastos.ai
            </a>
          </p>
          <div className="relative mt-2 w-full max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions and answers…"
              className="h-11 bg-card pl-10"
              aria-label="Search FAQ"
            />
          </div>
        </div>

        <MaskedHairline />

        <div className="relative bg-border p-px sm:p-1.5">
          <div
            className="relative overflow-hidden rounded-lg bg-card shadow-sm"
            style={{ maxHeight: expanded ? undefined : 590 }}
          >
            {!expanded ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-gradient-to-t from-card to-transparent" />
            ) : null}
            <div className="mx-auto max-w-3xl px-6 py-10">
              {filtered.map((group) => (
                <div key={group.title} className="mb-8">
                  <h3 className="mb-2 text-left font-medium text-muted-foreground text-xl">
                    {group.title}
                  </h3>
                  <Accordion multiple className="w-full">
                    {group.items.map((item) => (
                      <AccordionItem key={item.q} value={item.q} className="border-border">
                        <AccordionTrigger className="text-left text-base hover:no-underline">
                          {item.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground leading-relaxed">
                          {item.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))}
            </div>
            {!expanded ? (
              <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center pb-6">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full bg-card shadow-lg"
                  onClick={() => setExpanded(true)}
                >
                  Show All
                </Button>
              </div>
            ) : null}
          </div>
        </div>
        <MaskedHairline />
      </SectionSpine>
    </section>
  );
}
