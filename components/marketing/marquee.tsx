"use client";

import { cn } from "@/lib/utils";

export function Marquee({
  children,
  className,
  pauseOnHover,
  duration = "42s",
}: {
  children: React.ReactNode;
  className?: string;
  pauseOnHover?: boolean;
  duration?: string;
}) {
  return (
    <div
      className={cn(
        "group flex gap-[var(--gap)] overflow-hidden p-2 flex-row",
        pauseOnHover && "[&:hover_.animate-marquee]:[animation-play-state:paused]",
        className
      )}
      style={
        {
          "--duration": duration,
          "--gap": "12px",
        } as React.CSSProperties
      }
    >
      <div
        className="flex shrink-0 justify-around gap-[var(--gap)] animate-marquee flex-row"
        style={{ animationDirection: "normal" }}
      >
        {children}
      </div>
      <div
        className="flex shrink-0 justify-around gap-[var(--gap)] animate-marquee flex-row"
        aria-hidden
        style={{ animationDirection: "normal" }}
      >
        {children}
      </div>
    </div>
  );
}

export function TextShimmer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent [--base-color:hsl(var(--muted-foreground))] [--base-gradient-color:hsl(var(--foreground))] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))] [background-repeat:no-repeat,padding-box] animate-shimmer",
        className
      )}
      style={
        {
          "--spread": "120px",
          backgroundImage:
            "var(--bg), linear-gradient(var(--base-color), var(--base-color))",
        } as React.CSSProperties
      }
    >
      {children}
    </p>
  );
}
