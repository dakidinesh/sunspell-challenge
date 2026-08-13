"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { RevealStagger } from "@/components/marketing/motion";

/** Shared rail color — full-strength so side spines read on white. */
export const spineBorder = "border-border";

export function ScalePattern({
  className,
  size = "16px",
}: {
  className?: string;
  size?: string;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full overflow-hidden text-foreground/15 dark:text-foreground/5",
        className
      )}
      style={
        {
          "--scales-size": size,
          "--scales-angle": "315deg",
        } as React.CSSProperties
      }
    >
      <div
        className="h-full w-full bg-[repeating-linear-gradient(var(--scales-angle),currentColor_0,currentColor_1px,transparent_0,transparent_50%)]"
        style={{ backgroundSize: "var(--scales-size) var(--scales-size)" }}
      />
    </div>
  );
}

export function MaskedHairline({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "border-t border-border md:[mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]",
        className
      )}
    />
  );
}

/** Continuous left/right rails for marketing sections. */
export function SectionSpine({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-6xl bg-background/80 backdrop-blur-[2px] md:border-x md:border-border",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <Reveal>
      <div className="flex flex-col items-center gap-5 px-5 pt-20 pb-12 text-center md:pt-24">
        <div className="flex flex-col items-center gap-10 md:gap-12">
          <div className="relative inline-flex items-center justify-center">
            <svg
              className="pointer-events-none absolute size-24 text-illustration/30"
              viewBox="0 0 96 96"
              fill="none"
              aria-hidden
            >
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 5"
                opacity="0.7"
              />
              <ellipse
                cx="48"
                cy="48"
                rx="46"
                ry="28"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.45"
                transform="rotate(-18 48 48)"
              />
              <ellipse
                cx="48"
                cy="48"
                rx="46"
                ry="28"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.35"
                transform="rotate(32 48 48)"
              />
              <circle cx="48" cy="8" r="2.5" fill="currentColor" opacity="0.55" />
              <circle cx="88" cy="52" r="2" fill="currentColor" opacity="0.4" />
            </svg>
            <span
              className="relative inline-flex shrink-0 items-center justify-center rounded-full bg-illustration/10 p-3 text-illustration ring-1 ring-illustration/25"
              aria-hidden
            >
              {icon}
            </span>
          </div>
          <h2 className="max-w-2xl text-balance font-display text-3xl font-semibold text-foreground leading-[1.1] tracking-tight md:text-4xl">
            {title}
          </h2>
        </div>
        {description ? (
          <p className="max-w-3xl text-balance font-medium text-lg text-muted-foreground leading-snug tracking-tight md:text-xl">
            {description}
          </p>
        ) : null}
      </div>
    </Reveal>
  );
}

/** Header + hairlines + bento body inside one bordered column. */
export function FeatureSection({
  id,
  illustration,
  icon,
  title,
  description,
  children,
}: {
  id?: string;
  illustration?: string;
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="w-full"
      style={
        illustration
          ? ({ "--illustration": illustration } as React.CSSProperties)
          : undefined
      }
    >
      <SectionSpine>
        <SectionHeader icon={icon} title={title} description={description} />
        <MaskedHairline />
        <RevealStagger>
          <div className="bg-border p-px sm:p-1.5">{children}</div>
        </RevealStagger>
        <MaskedHairline />
      </SectionSpine>
    </section>
  );
}
