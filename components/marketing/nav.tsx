import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PodcastOSLogo } from "@/components/marketing/logo";

export function LandingNav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 md:px-10">
        <Link href="/" className="flex items-center gap-2.5 text-foreground">
          <PodcastOSLogo className="size-5 shrink-0 text-illustration" />
          <span className="font-display text-lg font-semibold tracking-tight">PodcastOS</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <Button
            render={<a href="#pricing" />}
            variant="ghost"
            size="sm"
            className="hidden font-medium text-muted-foreground hover:text-foreground lg:flex"
          >
            Pricing
          </Button>
          <Button
            render={<Link href="/demo" />}
            variant="secondary"
            size="sm"
            className="font-medium"
          >
            Log in
          </Button>
          <Button
            render={<Link href="/demo" />}
            size="sm"
            className="bg-foreground font-medium text-background hover:bg-foreground/90"
          >
            Explore PodcastOS
          </Button>
        </div>
      </nav>
    </header>
  );
}
