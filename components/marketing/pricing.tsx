"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MaskedHairline, SectionSpine } from "@/components/marketing/section";
import { MagicCard } from "@/components/marketing/bento-card";
import { cn } from "@/lib/utils";

const plans = [
  {
    name: "Starter",
    blurb: "Everything you need to publish and generate AI assets.",
    monthly: 49,
    yearly: 39,
    features: [
      "Up to 40,000 downloads / month",
      "Up to 2TB storage",
      "Auto-transcribe + summaries",
      "Standard AI Studio",
    ],
    cta: "secondary" as const,
    popular: false,
    footer: "storage" as const,
    meter: 35,
  },
  {
    name: "Pro",
    blurb: "For shows that publish often and want deeper AI strategy.",
    monthly: 99,
    yearly: 79,
    features: [
      "Up to 100,000 downloads / month",
      "Up to 6TB storage",
      "Advanced AI Studio",
      "AI Content Strategist",
      "Priority processing",
    ],
    cta: "primary" as const,
    popular: true,
    footer: "ai" as const,
    meter: 62,
  },
  {
    name: "Studio",
    blurb: "Power users and high-volume shows with large catalogs.",
    monthly: 249,
    yearly: 199,
    features: [
      "Up to 250,000 downloads / month",
      "Up to 15TB storage",
      "Expert AI + Strategist",
      "Clip suggestions at scale",
      "1:1 onboarding call",
    ],
    cta: "secondary" as const,
    popular: false,
    footer: "storage" as const,
    meter: 88,
  },
  {
    name: "Enterprise",
    blurb: "Networks and teams with custom pipelines.",
    monthly: null,
    yearly: null,
    features: [
      "Multiple shows",
      "Dedicated support channel",
      "White-glove migration",
      "Custom limits & SLA",
    ],
    cta: "secondary" as const,
    popular: false,
    footer: "ai" as const,
    meter: 100,
  },
];

function PlanFooterVisual({
  kind,
  meter,
}: {
  kind: "storage" | "ai";
  meter: number;
}) {
  if (kind === "storage") {
    return (
      <div className="mt-8 rounded-lg border border-border bg-muted/40 p-3">
        <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <span>Storage</span>
          <span className="tabular-nums text-illustration">{meter}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-gradient-to-r from-illustration/70 to-illustration"
            style={{ width: `${meter}%` }}
          />
        </div>
        <div className="mt-2.5 flex gap-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-3 flex-1 rounded-sm",
                i < Math.round((meter / 100) * 8)
                  ? "bg-illustration/40"
                  : "bg-border"
              )}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <span>AI stack</span>
        <span className="text-illustration">Active</span>
      </div>
      <div className="mt-2.5 flex items-end gap-1.5">
        {["Transcribe", "Summary", "Clips", "Strategy"].map((label, i) => {
          const h = 28 + i * 10;
          const on = meter >= (i + 1) * 25 || meter === 100;
          return (
            <div key={label} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={cn(
                  "w-full rounded-md",
                  on
                    ? "bg-gradient-to-t from-illustration/80 to-illustration/40"
                    : "bg-border"
                )}
                style={{ height: h }}
              />
              <span className="truncate text-[9px] text-muted-foreground">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PricingSection() {
  const [yearly, setYearly] = useState(false);

  return (
    <section
      id="pricing"
      className="relative isolate w-full scroll-mt-14"
      style={{ "--illustration": "var(--brand-foreground-2)" } as React.CSSProperties}
    >
      <SectionSpine>
        <div className="flex flex-col items-center gap-5 px-5 pt-24 pb-12 text-center">
          <h2 className="max-w-2xl text-balance font-display text-2xl font-semibold text-foreground leading-[1.1] tracking-tight md:text-4xl">
            Pricing that grows with your show
          </h2>
          <p className="max-w-3xl font-medium text-muted-foreground text-xl leading-snug tracking-tight">
            All plans include transcription, summaries, analytics, unlimited teammates, and a
            30-day money-back guarantee
          </p>
          <div className="flex rounded-full bg-muted/80 p-1">
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={cn(
                "min-h-10 rounded-full px-5 font-semibold text-sm",
                !yearly ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setYearly(true)}
              className={cn(
                "min-h-10 rounded-full px-5 font-semibold text-sm",
                yearly ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              Yearly{" "}
              <span className="ml-1 text-xs text-illustration uppercase">20% off</span>
            </button>
          </div>
        </div>
        <MaskedHairline />
        <div className="bg-border p-px sm:p-1.5">
          <div className="grid grid-cols-1 gap-px sm:gap-1.5 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const price = plan.monthly == null ? null : yearly ? plan.yearly : plan.monthly;
              return (
                <div key={plan.name} className="relative">
                  {plan.popular ? (
                    <div className="pointer-events-none absolute inset-0 z-10 animate-breathe rounded-lg border-2 border-illustration text-illustration/25">
                      <span className="absolute top-0 right-6 z-10 translate-y-[-50%] rounded-full bg-illustration px-3 py-1.5 font-semibold text-white text-xs uppercase tracking-wider">
                        Popular
                      </span>
                    </div>
                  ) : null}
                  <article className="relative flex h-full flex-col overflow-hidden rounded-lg bg-card shadow-sm">
                    <MagicCard className="h-full">
                      <div className="flex min-h-0 flex-col p-8">
                        <h3 className="font-display font-semibold text-foreground text-lg">{plan.name}</h3>
                        <p className="mt-2 text-pretty text-muted-foreground text-sm leading-snug">
                          {plan.blurb}
                        </p>
                        <div className="mt-6 border-t border-border pt-6">
                          {price == null ? (
                            <p className="font-medium text-4xl text-foreground tracking-tight">
                              Custom
                            </p>
                          ) : (
                            <p className="flex items-baseline gap-1 font-medium text-4xl text-foreground tabular-nums tracking-tight">
                              ${price}
                              <span className="font-medium text-lg text-muted-foreground">
                                / mo
                              </span>
                            </p>
                          )}
                          <p className="mt-1 font-medium text-muted-foreground text-sm">
                            {price == null
                              ? "Tailored to your team"
                              : yearly
                                ? "Billed yearly"
                                : "Billed monthly"}
                          </p>
                        </div>
                        <div className="mt-6">
                          <Button
                            render={<Link href="/demo" />}
                            variant={plan.cta === "primary" ? "default" : "outline"}
                            className="w-full rounded-lg"
                          >
                            {price == null ? "Book a demo" : "Explore PodcastOS"}
                          </Button>
                        </div>
                        <ul className="mt-8 flex flex-col gap-2.5">
                          {plan.features.map((f) => (
                            <li key={f} className="flex gap-2.5">
                              <Check className="mt-0.5 size-4 shrink-0 text-illustration" />
                              <span className="text-left text-foreground text-sm leading-snug">
                                {f}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <PlanFooterVisual kind={plan.footer} meter={plan.meter} />
                      </div>
                    </MagicCard>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
        <MaskedHairline />
      </SectionSpine>
    </section>
  );
}
