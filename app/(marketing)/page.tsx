import Link from "next/link";
import {
  Upload,
  Database,
  Brain,
  Layers2,
  DollarSign,
  Plus,
  Heart,
  CloudDownload,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingNav } from "@/components/marketing/nav";
import { PodcastOSLogo } from "@/components/marketing/logo";
import { LandingHero } from "@/components/marketing/hero-stage";
import {
  FeatureSection,
  MaskedHairline,
  Reveal,
  ScalePattern,
  SectionSpine,
} from "@/components/marketing/section";
import { BentoCard } from "@/components/marketing/bento-card";
import { Marquee, TextShimmer } from "@/components/marketing/marquee";
import { PricingSection } from "@/components/marketing/pricing";
import { FaqSection } from "@/components/marketing/faq";
import { showCovers } from "@/lib/demo/data";
import {
  AdvancedAnalyticsPreview,
  AiStudioPreview,
  AnalyticsSparkPreview,
  AudienceMixPreview,
  AudienceTargetPreview,
  ClipShipPreview,
  ClipTestPreview,
  ClipTimelinePreview,
  HostReadPreview,
  IntegrationsPreview,
  PlatformsQueuePreview,
  RelativePerfPreview,
  RetentionPreview,
  SponsorFitPreview,
  StrategistPreview,
  SyncPreview,
  TranscriptBlocksPreview,
  UploadDropPreview,
  TestimonialCardPreview,
  PlatformGlyph,
} from "@/components/marketing/previews";

const platforms = [
  "Spotify",
  "YouTube",
  "Apple",
  "RSS",
  "Megaphone",
  "Buzzsprout",
  "Transistor",
  "Captivate",
];

const testimonials = [
  {
    quote:
      "PodcastOS cut our post-production loop in half. Upload, transcript, summary, then we ship notes and clips from one place.",
    name: "Maya Chen",
    role: "Producer, Founder Frequency",
  },
  {
    quote:
      "The Content Strategist is the feature I didn't know I needed. Titles and publish timing stopped being gut feel.",
    name: "Jordan Blake",
    role: "Host, Signal & Noise",
  },
  {
    quote:
      "We migrated our catalog and finally see YouTube + Spotify performance together. Game changer for the team.",
    name: "Sam Okonkwo",
    role: "COO, After Hours Studio",
  },
];

export default function LandingPage() {
  return (
    <main className="landing min-h-screen bg-background text-foreground">
      <LandingNav />
      <LandingHero />

      <div className="relative z-20 overflow-hidden pb-8 pt-2">
        <div className="mb-5 flex justify-center px-4">
          <p className="font-medium text-sm text-muted-foreground tracking-tight md:text-base">
            Used by creators who take podcasting seriously
          </p>
        </div>
        <div className="relative [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <Marquee duration="42s">
            {showCovers.map((show) => {
              const initials = show.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? "")
                .join("");
              return (
                <div
                  key={show.name}
                  title={show.name}
                  className="group/cover relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_10px_28px_-14px_rgba(15,23,42,0.28)] transition duration-500 hover:-translate-y-0.5 hover:border-illustration/35 sm:w-[126px]"
                  style={
                    {
                      "--show-accent": show.accent,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="absolute inset-0 opacity-[0.14]"
                    style={{
                      background:
                        "radial-gradient(circle at 28% 22%, var(--show-accent), transparent 58%)",
                    }}
                  />
                  <div className="absolute inset-x-0 top-0 h-1 bg-[var(--show-accent)] opacity-80" />
                  <div className="absolute inset-0 flex flex-col justify-between p-2.5 sm:p-3">
                    <span
                      className="font-display text-lg font-semibold tracking-tight sm:text-2xl"
                      style={{ color: "var(--show-accent)" }}
                    >
                      {initials}
                    </span>
                    <div className="space-y-1.5">
                      <div className="flex h-3 items-end gap-0.5 opacity-50">
                        {[40, 70, 45, 90, 55, 75, 35].map((h, i) => (
                          <span
                            key={i}
                            className="w-0.5 rounded-full bg-[var(--show-accent)] sm:w-1"
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>
                      <span className="line-clamp-2 text-left text-[10px] font-medium leading-snug text-foreground/85 sm:text-xs">
                        {show.name}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </Marquee>
        </div>
      </div>

      <div className="relative h-8 md:[mask-image:linear-gradient(to_right,transparent_0%,black_15%,black_85%,transparent_100%)]">
        <ScalePattern className="text-border" />
      </div>

      <FeatureSection
        id="workflow"
        illustration="var(--brand-foreground)"
        icon={<Upload className="size-5" />}
        title="Upload once. Transcribe. Summarize. Publish."
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-4"
            title="Upload video or audio"
            description="Drop in your episode. We store it and kick off processing instantly."
          >
            <UploadDropPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Auto-transcribe + summary"
            description="Get a full transcript and a clear TL;DR with key points and topics."
          >
            <TranscriptBlocksPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Publish everywhere"
            description="Push video or audio to YouTube, Spotify, Apple, and RSS from one queue."
          >
            <PlatformsQueuePreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground-2)"
        icon={<Database className="size-5" />}
        title="All your data, in one place"
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-4"
            title="Multi-platform analytics"
            description="Downloads, watch time, and CTR across major platforms — unified."
          >
            <AnalyticsSparkPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Audience engagement"
            description="Track retention patterns and returning listeners in one view."
          >
            <RetentionPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Real audience insights"
            description="See new vs returning engagement without spreadsheet gymnastics."
          >
            <AudienceMixPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-8"
            title="Advanced analytics, calculated for you"
            description="Cross-episode retention, relative performance, and growth trends."
          >
            <AdvancedAnalyticsPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Relative performance"
            description="Compare each episode vs your usual — across every platform."
          >
            <RelativePerfPreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground)"
        icon={<Brain className="size-5" />}
        title="AI to understand what's working"
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-6"
            title="AI Studio from your transcript"
            description="Generate show notes, titles, threads, newsletters, and more — grounded in the real episode."
          >
            <AiStudioPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-6"
            title="AI Content Strategist"
            description="Analyze an episode for scores, quotes, titles, sponsors, and what to publish next."
          >
            <StrategistPreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground)"
        icon={<Layers2 className="size-5" />}
        title="Clip ideas that start from the transcript"
        description="Surface the moments worth testing — then ship winners to your main channels."
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-4"
            title="Highlight detection"
            description="Pull candidate clips from transcript timestamps automatically."
          >
            <ClipTimelinePreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Test what travels"
            description="Turn quotes and hooks into short-form experiments."
          >
            <ClipTestPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Ship the winners"
            description="Promote top-performing moments back to your main episode push."
          >
            <ClipShipPreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground-2)"
        icon={<DollarSign className="size-5" />}
        title="Monetize however you want"
        description="Bring your own sponsors — or use Strategist recommendations to find fit."
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-4"
            title="Host-read ready"
            description="Generate sponsor-friendly talking points from each episode summary."
          >
            <HostReadPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Audience-aware targeting"
            description="Match offers to who actually listens — not who you hope listens."
          >
            <AudienceTargetPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Sponsor suggestions"
            description="Content Strategist surfaces potential brand fits from episode themes."
          >
            <SponsorFitPreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground)"
        icon={<Plus className="size-5" />}
        title="And a few extras to make your life easier"
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-12">
          <BentoCard
            className="md:col-span-4"
            title="YouTube ↔ podcast sync"
            description="Keep video and audio distribution aligned without duplicate busywork."
          >
            <SyncPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Hosting integrations"
            description="Work with your existing stack while PodcastOS handles AI + analytics."
          >
            <IntegrationsPreview />
          </BentoCard>
          <BentoCard
            className="md:col-span-4"
            title="Automatic transcripts"
            description="Every upload gets transcribed. Summaries and AI Studio run on that source of truth."
          >
            <TranscriptBlocksPreview />
          </BentoCard>
        </div>
      </FeatureSection>

      <FeatureSection
        illustration="var(--brand-foreground-2)"
        icon={<Heart className="size-5" />}
        title="Loved by creators"
      >
        <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <BentoCard key={t.name} title="" description="">
              <TestimonialCardPreview
                quote={t.quote}
                name={t.name}
                role={t.role}
                index={i}
              />
            </BentoCard>
          ))}
        </div>
      </FeatureSection>

      <PricingSection />

      <SectionSpine>
        <MaskedHairline />
        <section className="flex flex-col items-center px-5 py-12 text-center">
          <h3 className="font-display font-semibold text-foreground text-lg">
            30-day money-back guarantee
          </h3>
          <div className="h-2" />
          <TextShimmer className="max-w-2xl text-sm leading-snug">
            Try PodcastOS risk-free. If it&apos;s not for you, get a full refund within 30 days.
          </TextShimmer>
        </section>
        <MaskedHairline />
      </SectionSpine>

      <section className="w-full">
        <SectionSpine>
          <Reveal>
            <div className="flex flex-col items-center gap-5 px-5 pt-24 pb-12 text-center">
              <span className="inline-flex rounded-full bg-illustration/10 p-3 text-illustration ring-1 ring-illustration/25">
                <CloudDownload className="size-5" />
              </span>
              <h2 className="max-w-2xl text-balance font-display text-2xl font-semibold text-foreground leading-[1.1] tracking-tight md:text-4xl">
                Don&apos;t lose your data
              </h2>
              <p className="max-w-3xl font-medium text-muted-foreground text-xl leading-snug tracking-tight">
                Bring your catalog with you. Keep ratings, followers, and momentum — then add
                transcription, summaries, and AI on top.
              </p>
            </div>
          </Reveal>
          <MaskedHairline />
          <div className="flex flex-col items-center px-5 py-12">
            <p className="text-center font-medium text-muted-foreground text-sm uppercase tracking-widest">
              Import from any platform
            </p>
            <div className="relative mt-6 w-full [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
              <Marquee pauseOnHover duration="48s" className="[--gap:28px]">
                {platforms.map((p) => (
                  <PlatformGlyph key={p} name={p} />
                ))}
              </Marquee>
            </div>
            <div className="mt-16 flex flex-col items-center gap-3">
              <Button render={<Link href="/demo" />} className="rounded-full">
                Start your migration
              </Button>
              <TextShimmer className="mt-1 text-base">
                Free migration assistance included
              </TextShimmer>
            </div>
          </div>
          <MaskedHairline />
        </SectionSpine>
      </section>

      <div className="relative h-8 md:[mask-image:linear-gradient(to_right,transparent_0%,black_15%,black_85%,transparent_100%)]">
        <ScalePattern className="text-border" />
      </div>

      <div className="flex justify-center py-8">
        <span className="inline-flex rounded-full bg-illustration/10 p-3 text-illustration ring-1 ring-illustration/25">
          <BookOpen className="size-5" />
        </span>
      </div>
      <FaqSection />

      <section className="w-full">
        <SectionSpine>
          <MaskedHairline />
          <div className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="animate-mesh-pulse size-[min(90%,480px)] rounded-full bg-[radial-gradient(circle,hsl(173_60%_40%/0.22),transparent_68%)]" />
            </div>
            <ScalePattern className="opacity-20" />
            <Reveal>
              <div className="relative flex flex-col items-center px-5 py-24 text-center md:py-32">
                <h2 className="mb-6 max-w-2xl text-balance font-display text-3xl font-semibold text-foreground leading-[1.1] tracking-tight md:text-4xl">
                  Grow your podcast with PodcastOS
                </h2>
                <Button
                  render={<Link href="/demo" />}
                  size="lg"
                  className="h-11 min-w-32 rounded-full bg-foreground px-8 text-background hover:bg-foreground/90"
                >
                  Explore PodcastOS
                </Button>
              </div>
            </Reveal>
          </div>
          <MaskedHairline />
        </SectionSpine>
      </section>

      <div className="relative h-8 md:[mask-image:linear-gradient(to_right,transparent_0%,black_15%,black_85%,transparent_100%)]">
        <ScalePattern className="text-border" />
      </div>

      <footer className="relative isolate w-full">
        <SectionSpine>
          <div className="px-8 pt-20 pb-32 md:pb-44">
            <div className="flex flex-col justify-between gap-14 lg:flex-row">
              <div>
                <div className="flex items-center gap-2">
                  <PodcastOSLogo className="size-5 text-illustration" />
                  <p className="font-display text-2xl font-semibold text-foreground tracking-tight">
                    PodcastOS
                  </p>
                </div>
                <p className="mt-3 text-muted-foreground text-sm">
                  © {new Date().getFullYear()} PodcastOS. All rights reserved
                </p>
              </div>
              <div className="grid max-w-[400px] flex-1 grid-cols-2 gap-10">
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
                    Legal
                  </p>
                  <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
                    <li>
                      <a href="#" className="hover:text-foreground">
                        Privacy Policy
                      </a>
                    </li>
                    <li>
                      <a href="#" className="hover:text-foreground">
                        Terms of Service
                      </a>
                    </li>
                    <li>
                      <a
                        href="mailto:support@podcastos.ai"
                        className="hover:text-foreground"
                      >
                        Contact Us
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
                    Product
                  </p>
                  <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
                    <li>
                      <Link href="/demo" className="hover:text-foreground">
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <a href="#pricing" className="hover:text-foreground">
                        Pricing
                      </a>
                    </li>
                    <li>
                      <Link href="/demo" className="hover:text-foreground">
                        AI Studio
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </SectionSpine>
      </footer>
    </main>
  );
}
