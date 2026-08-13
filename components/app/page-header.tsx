"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { easeOut } from "@/components/marketing/motion";

export function PageHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();

  const body = (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        <motion.div
          className="mb-2 flex items-center gap-2"
          initial={reduce ? false : { opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: easeOut }}
        >
          <motion.span
            className="size-1.5 rounded-full bg-illustration shadow-[0_0_10px_hsl(var(--illustration)/0.55)]"
            animate={
              reduce
                ? undefined
                : { scale: [1, 1.35, 1], opacity: [0.7, 1, 0.7] }
            }
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Workspace
          </span>
        </motion.div>
        <motion.h1
          className="text-balance font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.5, ease: easeOut, delay: 0.05 }}
        >
          {title}
        </motion.h1>
        {description ? (
          <motion.p
            className="mt-1.5 max-w-xl text-sm text-muted-foreground"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: easeOut, delay: 0.12 }}
          >
            {description}
          </motion.p>
        ) : null}
      </div>
      {action ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: easeOut, delay: 0.15 }}
        >
          {action}
        </motion.div>
      ) : null}
    </div>
  );

  return body;
}
