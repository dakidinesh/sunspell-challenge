"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

export function MagicCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.MouseEvent) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={cn(
        "group relative isolate overflow-hidden rounded-lg border border-transparent [--gradient-color:transparent] [--gradient-from-color:hsl(var(--illustration))] [--gradient-to-color:hsl(var(--illustration))] dark:[--gradient-color:hsl(var(--illustration)/0.15)] dark:[--gradient-from-color:white] dark:[--gradient-to-color:hsl(var(--illustration))]",
        className
      )}
      style={{
        background: `linear-gradient(hsl(var(--card)) 0 0) padding-box,
          radial-gradient(200px circle at var(--mx, -200px) var(--my, -200px),
            var(--gradient-from-color),
            var(--gradient-to-color),
            transparent 100%
          ) border-box`,
      }}
    >
      <div className="absolute inset-px z-20 rounded-[inherit] bg-card" />
      <div
        className="pointer-events-none absolute inset-px z-30 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(200px circle at var(--mx, -200px) var(--my, -200px),
              var(--gradient-color),
              transparent 100%
            )`,
          opacity: 0.8,
        }}
      />
      <div className="relative z-40 flex h-full flex-col">{children}</div>
    </div>
  );
}

export function BentoCard({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const hasCopy = Boolean(title || description);
  return (
    <article
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden rounded-lg bg-card shadow-sm",
        className
      )}
    >
      <MagicCard className="h-full">
        {hasCopy ? (
          <div className="p-8 pb-6">
            {title ? (
              <h3 className="font-display font-semibold text-foreground text-lg leading-snug">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="mt-2 text-pretty pr-6 text-base text-muted-foreground leading-snug">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}
        {children ? (
          <div
            className={cn(
              "relative min-h-[220px] flex-1 overflow-hidden px-6 pb-6",
              !hasCopy && "p-8"
            )}
          >
            {children}
          </div>
        ) : (
          <div className="relative min-h-[180px] flex-1" />
        )}
      </MagicCard>
    </article>
  );
}
