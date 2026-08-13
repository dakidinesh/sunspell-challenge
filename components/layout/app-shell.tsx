"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  LayoutDashboard,
  FolderKanban,
  Mic2,
  BarChart3,
  Sparkles,
  Send,
  Settings,
  Upload,
  Menu,
  Scissors,
  Film,
  ImageIcon,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PodcastOSLogo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { demoUser } from "@/lib/demo/data";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { WorkspaceAtmosphere } from "@/components/app/workspace-atmosphere";
import { easeOut } from "@/components/marketing/motion";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/episodes", label: "Episodes", icon: Mic2 },
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/clips", label: "Clips", icon: Scissors },
  { href: "/exports", label: "Exports", icon: Film },
  { href: "/thumbnails", label: "Thumbnails", icon: ImageIcon },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/audience-insights", label: "Audience Insights", icon: Users },
  { href: "/ai-studio", label: "AI Studio", icon: Sparkles },
  { href: "/publishing", label: "Publishing", icon: Send },
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <nav className="flex flex-col gap-0.5 px-3">
      {nav.map((item, i) => {
        const active =
          pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <motion.div
            key={item.href}
            initial={reduce ? false : { opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: 0.04 * i, ease: easeOut }}
          >
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
              )}
            >
              {active ? (
                <motion.span
                  layoutId={reduce ? undefined : "nav-active"}
                  className="absolute inset-0 rounded-lg bg-illustration/10 ring-1 ring-illustration/25"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
              <motion.span
                className={cn(
                  "relative flex size-8 items-center justify-center rounded-md",
                  active
                    ? "bg-illustration/15 text-illustration"
                    : "bg-foreground/[0.04] text-muted-foreground group-hover:text-foreground"
                )}
                whileHover={reduce ? undefined : { scale: 1.08, rotate: -3 }}
                whileTap={reduce ? undefined : { scale: 0.95 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
              >
                <Icon className="size-4" />
              </motion.span>
              <span className="relative">{item.label}</span>
              {active ? (
                <motion.span
                  layoutId={reduce ? undefined : "nav-dot"}
                  className="relative ml-auto size-1.5 rounded-full bg-illustration shadow-[0_0_8px_hsl(var(--illustration)/0.7)]"
                />
              ) : null}
            </Link>
          </motion.div>
        );
      })}
    </nav>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const reduce = useReducedMotion();

  return (
    <div className="relative flex h-full flex-col">
      <motion.div
        className="relative flex items-center gap-2.5 px-5 py-6"
        initial={reduce ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: easeOut }}
      >
        <motion.div
          animate={reduce ? undefined : { rotate: [0, -4, 4, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <PodcastOSLogo className="size-5 text-illustration" />
        </motion.div>
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-foreground">
            PodcastOS
          </p>
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Demo studio
          </p>
        </div>
      </motion.div>
      <NavLinks onNavigate={onNavigate} />
      <div className="relative mt-auto border-t border-border/70 p-4">
        <motion.div
          className="flex items-center gap-3 rounded-lg border border-border/70 bg-background/60 p-3"
          whileHover={reduce ? undefined : { scale: 1.01 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          <Avatar className="size-9 ring-2 ring-illustration/25">
            <AvatarFallback className="bg-illustration text-xs text-white">AR</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{demoUser.name}</p>
            <p className="truncate text-xs capitalize text-muted-foreground">
              {demoUser.plan} plan
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const reduce = useReducedMotion();
  const pathname = usePathname();

  const asideClassName =
    "relative z-10 sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-border/70 bg-card/80 backdrop-blur-xl lg:block";

  // #region agent log
  useEffect(() => {
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "pre-fix",
        hypothesisId: "A",
        location: "app-shell.tsx:AppShell-client",
        message: "Client AppShell mounted aside classes",
        data: {
          pathname,
          asideClassName,
          hasSticky: asideClassName.includes("sticky"),
          reduceMotion: Boolean(reduce),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }, [pathname, asideClassName, reduce]);
  // #endregion

  // #region agent log
  if (typeof window === "undefined") {
    fetch("http://127.0.0.1:7423/ingest/56df008a-98e4-48f5-9cf8-24fc2b782ab8", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "0936d9",
      },
      body: JSON.stringify({
        sessionId: "0936d9",
        runId: "pre-fix",
        hypothesisId: "A",
        location: "app-shell.tsx:AppShell-server",
        message: "Server AppShell render aside classes",
        data: {
          pathname,
          asideClassName,
          hasSticky: asideClassName.includes("sticky"),
          reduceMotion: Boolean(reduce),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
  }
  // #endregion

  return (
    <div className="workspace relative min-h-screen text-foreground">
      <WorkspaceAtmosphere />
      <div className="relative flex min-h-screen">
        <aside className={asideClassName}>
          <SidebarBody />
        </aside>
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border/60 bg-background/75 px-4 backdrop-blur-xl lg:px-8">
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger
                render={
                  <Button variant="ghost" size="icon" className="lg:hidden" />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="workspace w-64 border-border bg-card p-0"
              >
                <SidebarBody onNavigate={() => setSheetOpen(false)} />
              </SheetContent>
            </Sheet>

            <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span className="size-1.5 animate-pulse rounded-full bg-illustration" />
              Live demo workspace
            </div>

            <div className="flex-1" />

            <motion.div
              whileHover={reduce ? undefined : { scale: 1.02 }}
              whileTap={reduce ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.2, ease: easeOut }}
            >
              <Button
                render={<Link href="/upload" />}
                size="sm"
                className="rounded-md bg-foreground font-medium text-background hover:bg-foreground/90"
              >
                <Upload className="size-3.5" />
                Upload episode
              </Button>
            </motion.div>
          </header>
          <main className="relative flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
