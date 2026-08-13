"use client";

import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Soft broadcast rings, drifting orbs, and a scan line behind the hero. */
export function AmbientField({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
      aria-hidden
    >
      <div
        className={cn(
          "absolute left-1/2 top-[18%] size-[min(90vw,720px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-illustration/20",
          !reduce && "animate-orbit-slow"
        )}
      />
      <div
        className={cn(
          "absolute left-1/2 top-[18%] size-[min(70vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-illustration/15",
          !reduce && "animate-orbit-slow [animation-duration:28s] [animation-direction:reverse]"
        )}
      />
      <div
        className={cn(
          "absolute left-1/2 top-[18%] size-[min(48vw,340px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-illustration/25",
          !reduce && "animate-orbit-slow [animation-duration:18s]"
        )}
      />

      <div
        className={cn(
          "absolute -left-10 top-1/3 size-40 rounded-full bg-illustration/15 blur-3xl",
          !reduce && "animate-drift"
        )}
      />
      <div
        className={cn(
          "absolute -right-8 top-1/4 size-52 rounded-full bg-sky-400/10 blur-3xl",
          !reduce && "animate-drift [animation-delay:2s] [animation-direction:reverse]"
        )}
      />
      <div
        className={cn(
          "absolute bottom-1/4 left-1/3 size-32 rounded-full bg-teal-500/10 blur-2xl",
          !reduce && "animate-drift [animation-delay:1.2s]"
        )}
      />

      {!reduce ? (
        <div className="absolute inset-x-0 top-[22%] h-px animate-scan bg-gradient-to-r from-transparent via-illustration/40 to-transparent" />
      ) : null}

      <svg
        className="absolute inset-0 h-full w-full opacity-[0.12]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="ambient-glow" cx="50%" cy="20%" r="50%">
            <stop offset="0%" stopColor="hsl(173 72% 36%)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="hsl(173 72% 36%)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#ambient-glow)" />
      </svg>
    </div>
  );
}
