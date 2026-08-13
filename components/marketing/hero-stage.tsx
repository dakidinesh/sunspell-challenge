"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { PodcastOSLogo } from "@/components/marketing/logo";
import { ScalePattern } from "@/components/marketing/section";
import { AmbientField } from "@/components/marketing/ambient-field";
import { easeOut, fadeUp, staggerContainer } from "@/components/marketing/motion";

const bars = [28, 52, 38, 72, 44, 88, 56, 64, 42, 78, 50, 36, 68, 48, 82, 40];

const transcriptLines = [
  "Host: The narrative has to feel earned, not manufactured.",
  "Guest: Start with the constraint — capital, time, or trust.",
  "Host: Then let the story do the heavy lifting.",
];

const scores = [
  { label: "Content", value: 91 },
  { label: "Virality", value: 84 },
  { label: "Clips", value: 12 },
];

export function LandingHero() {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex min-h-[min(100svh,1200px)] flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <ScalePattern className="opacity-35" />
        <AmbientField />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" />
      </div>

      <div className="relative z-20 flex grow flex-col justify-center pt-[100px] sm:pt-[110px]">
        <section
          id="hero"
          className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 text-center"
        >
          <motion.div
            className="flex flex-col items-center"
            variants={reduce ? undefined : staggerContainer}
            initial={reduce ? false : "hidden"}
            animate={reduce ? undefined : "show"}
          >
            <motion.div
              className="mb-6 flex items-center gap-3 text-foreground sm:mb-8"
              variants={reduce ? undefined : fadeUp}
            >
              <PodcastOSLogo className="size-9 text-illustration sm:size-11" />
              <span className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
                PodcastOS
              </span>
            </motion.div>

            <motion.h1
              className="max-w-4xl text-balance font-display text-4xl font-semibold tracking-tight text-foreground sm:text-6xl sm:leading-[1.05]"
              variants={reduce ? undefined : fadeUp}
            >
              Stop guessing what content works.
            </motion.h1>

            <motion.p
              className="mt-4 max-w-2xl text-balance text-base text-muted-foreground leading-snug tracking-tight sm:mt-5 sm:text-xl"
              variants={reduce ? undefined : fadeUp}
            >
              Upload video or audio, auto-transcribe every episode, get summaries, then
              publish and analyze with AI.
            </motion.p>

            <motion.div
              className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-8"
              variants={reduce ? undefined : fadeUp}
            >
              <Button
                render={<Link href="/demo" />}
                size="lg"
                className="h-11 rounded-md bg-foreground px-6 text-background hover:bg-foreground/90 sm:text-base"
              >
                Explore PodcastOS
              </Button>
              <Button
                render={<a href="#workflow" />}
                size="lg"
                variant="ghost"
                className="h-11 rounded-md bg-foreground/5 px-6 text-foreground/70 hover:bg-foreground/10 hover:text-foreground sm:text-base"
              >
                Watch Demo
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            className="mt-12 w-full sm:mt-16"
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: easeOut }}
          >
            <HeroStage />
          </motion.div>
        </section>
      </div>
    </div>
  );
}

function HeroStage() {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<"Processing" | "Ready">("Processing");

  useEffect(() => {
    if (reduce) {
      setStatus("Ready");
      return;
    }
    setStatus("Processing");
    const id = window.setTimeout(() => setStatus("Ready"), 1600);
    const loop = window.setInterval(() => {
      setStatus("Processing");
      window.setTimeout(() => setStatus("Ready"), 1400);
    }, 7000);
    return () => {
      window.clearTimeout(id);
      window.clearInterval(loop);
    };
  }, [reduce]);

  return (
    <div className="relative w-full overflow-hidden border-y border-border bg-[#0c1214] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(173_60%_40%/0.28),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:32px_32px]" />
      {!reduce ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px animate-scan bg-gradient-to-r from-transparent via-teal-300/50 to-transparent" />
      ) : null}

      <div className="relative mx-auto grid max-w-5xl gap-0 md:grid-cols-[1.1fr_0.9fr]">
        <div className="border-b border-white/10 p-5 sm:p-8 md:border-b-0 md:border-r">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/40">
                Episode workspace
              </p>
              <p className="mt-1 font-display text-lg font-semibold tracking-tight">
                Series A Narrative
              </p>
            </div>
            <motion.span
              key={status}
              initial={reduce ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className={
                status === "Ready"
                  ? "rounded-full bg-teal-400/15 px-2.5 py-1 text-[11px] font-medium text-teal-300"
                  : "rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-200"
              }
            >
              {status}
            </motion.span>
          </div>

          <div className="flex h-20 items-end gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-3 sm:h-24">
            {bars.map((h, i) => (
              <motion.div
                key={i}
                className="flex-1 rounded-sm bg-gradient-to-t from-teal-600 to-teal-300 origin-bottom"
                initial={reduce ? false : { scaleY: 0.2, opacity: 0.4 }}
                animate={
                  reduce
                    ? { scaleY: 1, opacity: 1 }
                    : {
                        scaleY: [0.35, 1, 0.55, 0.9],
                        opacity: 1,
                      }
                }
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        duration: 1.6,
                        repeat: Infinity,
                        repeatType: "mirror",
                        delay: i * 0.06,
                        ease: "easeInOut",
                      }
                }
                style={{ height: `${h}%` }}
              />
            ))}
          </div>

          <div className="mt-5 space-y-2.5">
            {transcriptLines.map((line, i) => (
              <motion.div
                key={line}
                className="rounded-md border border-white/8 bg-white/[0.04] px-3 py-2 text-left text-xs leading-relaxed text-white/70 sm:text-sm"
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1 - i * 0.12, x: 0 }}
                transition={{ delay: 0.45 + i * 0.18, duration: 0.45, ease: easeOut }}
              >
                {line}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:p-8">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.45 }}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/40">
              AI summary
            </p>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              A practical system for shipping a Series A narrative without sounding corporate —
              constraints first, story second, proof last.
            </p>
          </motion.div>
          <div className="flex flex-wrap gap-2">
            {["Fundraising", "Story craft", "Founder voice"].map((t, i) => (
              <motion.span
                key={t}
                initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9 + i * 0.1, duration: 0.35 }}
                className="rounded-full border border-teal-400/25 bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium text-teal-200"
              >
                {t}
              </motion.span>
            ))}
          </div>
          <div className="mt-auto grid grid-cols-3 gap-2 pt-2">
            {scores.map((s, i) => (
              <ScoreTile key={s.label} {...s} delay={1.1 + i * 0.12} reduce={Boolean(reduce)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreTile({
  label,
  value,
  delay,
  reduce,
}: {
  label: string;
  value: number;
  delay: number;
  reduce: boolean;
}) {
  const [n, setN] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) {
      setN(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start - delay * 1000) / duration);
      if (t < 0) {
        frame = requestAnimationFrame(tick);
        return;
      }
      setN(Math.round(value * t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, delay, reduce]);

  return (
    <motion.div
      className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-3 text-center"
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      <p className="font-display text-xl font-semibold tabular-nums text-white">{n}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/40">{label}</p>
    </motion.div>
  );
}
