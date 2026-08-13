"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Soft teal mesh matching the landing AmbientField language. */
export function WorkspaceAtmosphere({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden
    >
      <div
        className={cn(
          "absolute left-[12%] top-[8%] size-[min(55vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-illustration/15",
          !reduce && "animate-orbit-slow"
        )}
      />
      <div
        className={cn(
          "absolute right-[8%] top-[18%] size-[min(40vw,280px)] rounded-full border border-dashed border-[hsl(var(--brand-foreground-2)/0.2)]",
          !reduce && "animate-orbit-slow [animation-duration:28s] [animation-direction:reverse]"
        )}
      />

      <div
        className={cn(
          "absolute -left-16 top-28 size-64 rounded-full bg-illustration/10 blur-3xl",
          !reduce && "animate-drift"
        )}
      />
      <div
        className={cn(
          "absolute -right-10 top-36 size-72 rounded-full bg-[hsl(var(--brand-foreground-2)/0.1)] blur-3xl",
          !reduce && "animate-drift [animation-delay:1.5s] [animation-direction:reverse]"
        )}
      />
      <div
        className={cn(
          "absolute bottom-24 left-1/3 size-48 rounded-full bg-illustration/8 blur-3xl",
          !reduce && "animate-drift [animation-delay:0.8s]"
        )}
      />

      {!reduce
        ? [0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={i}
              className="absolute size-1.5 rounded-full bg-illustration/40"
              style={{
                left: `${12 + i * 14}%`,
                top: `${18 + (i % 3) * 22}%`,
              }}
              animate={{
                y: [0, -18, 0],
                opacity: [0.2, 0.7, 0.2],
                scale: [1, 1.4, 1],
              }}
              transition={{
                duration: 4 + i * 0.5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.4,
              }}
            />
          ))
        : null}

      {!reduce ? (
        <div className="absolute inset-x-0 top-0 h-px animate-scan bg-gradient-to-r from-transparent via-illustration/40 to-transparent [animation-duration:8s]" />
      ) : null}
    </div>
  );
}

/** Mini equalizer bars — teal studio accent. */
export function WaveformBars({
  className,
  bars = 12,
}: {
  className?: string;
  bars?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("flex h-8 items-end gap-0.5", className)} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <motion.span
          key={i}
          className="w-1 origin-bottom rounded-full bg-gradient-to-t from-illustration/35 to-[hsl(var(--brand-foreground-2))]"
          style={{ height: `${35 + ((i * 17) % 65)}%` }}
          animate={
            reduce
              ? undefined
              : {
                  scaleY: [0.45, 1, 0.55, 0.9, 0.45],
                }
          }
          transition={{
            duration: 1.4 + (i % 4) * 0.15,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.07,
          }}
        />
      ))}
    </div>
  );
}
