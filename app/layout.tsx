import type { Metadata } from "next";
import { Geist, Geist_Mono, Syne } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "PodcastOS AI | The AI Workspace for Podcast Creators",
    template: "%s | PodcastOS AI",
  },
  description:
    "Upload video or audio, auto-transcribe episodes, generate summaries, and publish everywhere with AI.",
  openGraph: {
    title: "PodcastOS AI | The AI Workspace for Podcast Creators",
    description:
      "Upload video or audio, auto-transcribe episodes, generate summaries, and publish everywhere with AI.",
    siteName: "PodcastOS",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${syne.variable} min-h-screen font-sans antialiased`}
      >
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  );
}
