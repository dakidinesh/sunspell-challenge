import type {
  ActivityItem,
  AnalyticsPoint,
  DashboardStats,
  Episode,
  NotificationItem,
  Project,
  PublishingJob,
  StrategistReport,
  User,
} from "@/types";

export const demoUser: User = {
  id: "user_demo",
  name: "Alex Rivera",
  email: "alex@podcastos.ai",
  plan: "pro",
};

export const demoProjects: Project[] = [
  {
    id: "proj_1",
    name: "Founder Frequency",
    description: "Weekly conversations with builders shipping in public.",
    coverGradient: "from-violet-600 to-indigo-500",
    episodeCount: 42,
    storageUsedGb: 128,
    updatedAt: "2026-07-15T10:00:00Z",
  },
  {
    id: "proj_2",
    name: "Signal & Noise",
    description: "Deep dives on media, attention, and AI-native storytelling.",
    coverGradient: "from-sky-500 to-blue-700",
    episodeCount: 18,
    storageUsedGb: 64,
    updatedAt: "2026-07-14T16:00:00Z",
  },
  {
    id: "proj_3",
    name: "After Hours Studio",
    description: "Late-night creator craft sessions and clip breakdowns.",
    coverGradient: "from-fuchsia-600 to-purple-800",
    episodeCount: 9,
    storageUsedGb: 31,
    updatedAt: "2026-07-12T09:00:00Z",
  },
];

export const demoEpisodes: Episode[] = [
  {
    id: "ep_1",
    projectId: "proj_1",
    title: "How to ship a Series A narrative without sounding corporate",
    status: "published",
    mediaType: "video",
    durationSeconds: 3120,
    publishedAt: "2026-07-14T15:00:00Z",
    createdAt: "2026-07-13T12:00:00Z",
    thumbnailGradient: "from-violet-500 to-blue-600",
    downloads: 18420,
    summary: {
      tldr: "A practical playbook for founders to tell a crisp growth story that investors and listeners both trust.",
      keyPoints: [
        "Lead with a single non-obvious insight, not a feature list",
        "Use retention metrics as narrative proof, not vanity charts",
        "Cut corporate filler: every paragraph must earn a listener’s attention",
      ],
      topics: ["fundraising", "storytelling", "founder content"],
    },
    transcript:
      "Welcome back to Founder Frequency. Today we're unpacking how to ship a Series A narrative that feels human...\n\n[00:02:14] The mistake most founders make is starting with the product. Start with the tension your customer lives in every day.\n\n[00:08:40] When you talk about growth, don't show raw downloads. Show what percentage of listeners come back within seven days.\n\n[00:21:05] If a sentence could appear on any SaaS homepage, delete it. Specificity is the only signal that survives.",
  },
  {
    id: "ep_2",
    projectId: "proj_1",
    title: "Retention > reach: the metric creators ignore",
    status: "published",
    mediaType: "audio",
    durationSeconds: 2580,
    publishedAt: "2026-07-07T15:00:00Z",
    createdAt: "2026-07-06T11:00:00Z",
    thumbnailGradient: "from-indigo-500 to-cyan-500",
    downloads: 22100,
    summary: {
      tldr: "Why episode-to-episode retention predicts growth better than spike-driven reach.",
      keyPoints: [
        "Map drop-off to chapter structure",
        "Design cold opens for returning listeners",
        "Treat clips as experiments, not afterthoughts",
      ],
      topics: ["retention", "analytics", "clips"],
    },
    transcript:
      "Reach is a vanity metric when nobody stays. In this episode we break down retention curves across YouTube and Spotify...",
  },
  {
    id: "ep_3",
    projectId: "proj_2",
    title: "AI show notes that actually sound like you",
    status: "ready",
    mediaType: "video",
    durationSeconds: 1980,
    createdAt: "2026-07-16T08:00:00Z",
    thumbnailGradient: "from-purple-500 to-pink-500",
    downloads: 0,
    summary: {
      tldr: "Train your AI workspace on tone examples so show notes stop sounding generic.",
      keyPoints: [
        "Feed 5 past episodes as style references",
        "Separate SEO description from human show notes",
        "Keep one signature phrase per episode",
      ],
      topics: ["AI writing", "brand voice", "distribution"],
    },
    transcript:
      "Generic AI copy is easy to spot. Here's how PodcastOS users keep voice consistency while moving 10x faster...",
  },
  {
    id: "ep_4",
    projectId: "proj_2",
    title: "Cross-platform analytics in one dashboard",
    status: "processing",
    mediaType: "video",
    durationSeconds: 2400,
    createdAt: "2026-07-17T14:00:00Z",
    thumbnailGradient: "from-blue-500 to-violet-600",
    downloads: 0,
  },
  {
    id: "ep_5",
    projectId: "proj_3",
    title: "Clip testing: what won this week",
    status: "published",
    mediaType: "video",
    durationSeconds: 1620,
    publishedAt: "2026-07-10T18:00:00Z",
    createdAt: "2026-07-09T10:00:00Z",
    thumbnailGradient: "from-fuchsia-500 to-rose-500",
    downloads: 9800,
    summary: {
      tldr: "Three clip formats tested; controversy-light debates outperformed listicles by 41%.",
      keyPoints: [
        "Hook in first 1.5 seconds",
        "Face + caption beats B-roll alone",
        "Post winners within 24h of episode publish",
      ],
      topics: ["clips", "A/B testing", "short-form"],
    },
    transcript: "This week we tested twelve clips from After Hours Studio...",
  },
  {
    id: "ep_6",
    projectId: "proj_1",
    title: "Building an AI content strategist into your workflow",
    status: "ready",
    mediaType: "audio",
    durationSeconds: 2760,
    createdAt: "2026-07-15T09:00:00Z",
    thumbnailGradient: "from-violet-600 to-blue-500",
    downloads: 0,
    summary: {
      tldr: "How teams use episode analysis to pick titles, sponsors, and next topics with less guesswork.",
      keyPoints: [
        "Score content and virality separately",
        "Use top quotes for LinkedIn and newsletter opens",
        "Schedule publishes when returning listeners are online",
      ],
      topics: ["AI strategy", "workflow", "sponsorship"],
    },
    transcript:
      "Content strategy used to be a spreadsheet. Now it's a living report generated after every upload...",
  },
  {
    id: "ep_7",
    projectId: "proj_3",
    title: "Thumbnail psychology for video podcasts",
    status: "published",
    mediaType: "video",
    durationSeconds: 1440,
    publishedAt: "2026-07-03T12:00:00Z",
    createdAt: "2026-07-02T09:00:00Z",
    thumbnailGradient: "from-orange-500 to-pink-600",
    downloads: 15200,
  },
  {
    id: "ep_8",
    projectId: "proj_2",
    title: "Migrating your back catalog without losing ratings",
    status: "published",
    mediaType: "audio",
    durationSeconds: 2100,
    publishedAt: "2026-06-28T15:00:00Z",
    createdAt: "2026-06-27T11:00:00Z",
    thumbnailGradient: "from-teal-500 to-indigo-600",
    downloads: 11240,
  },
];

export const demoStats: DashboardStats = {
  episodesPublished: 74,
  monthlyDownloads: 412850,
  growthPercent: 18.4,
  revenue: 12450,
  storageUsedGb: 223,
  storageLimitGb: 600,
};

export const demoActivity: ActivityItem[] = [
  {
    id: "a1",
    type: "processed",
    message: "Transcript + summary ready for “AI show notes that actually sound like you”",
    time: "12m ago",
  },
  {
    id: "a2",
    type: "published",
    message: "Published “How to ship a Series A narrative” to YouTube & Spotify",
    time: "2h ago",
  },
  {
    id: "a3",
    type: "ai",
    message: "Content Strategist finished analysis for “Retention > reach”",
    time: "5h ago",
  },
  {
    id: "a4",
    type: "scheduled",
    message: "Queued “Clip testing: what won this week” for Apple Podcasts",
    time: "1d ago",
  },
  {
    id: "a5",
    type: "upload",
    message: "Upload started for “Cross-platform analytics in one dashboard”",
    time: "1d ago",
  },
];

export const demoNotifications: NotificationItem[] = [
  {
    id: "n1",
    title: "Processing complete",
    body: "Your episode transcript and summary are ready to review.",
    read: false,
    time: "12m ago",
  },
  {
    id: "n2",
    title: "Downloads up 18%",
    body: "Founder Frequency is outperforming last month’s average.",
    read: false,
    time: "3h ago",
  },
  {
    id: "n3",
    title: "Publishing success",
    body: "Episode synced to YouTube, Spotify, and RSS.",
    read: true,
    time: "1d ago",
  },
];

export const demoQueue: PublishingJob[] = [
  {
    id: "q1",
    episodeId: "ep_3",
    episodeTitle: "AI show notes that actually sound like you",
    platform: "YouTube",
    status: "scheduled",
    scheduledAt: "2026-07-18T15:00:00Z",
  },
  {
    id: "q2",
    episodeId: "ep_3",
    episodeTitle: "AI show notes that actually sound like you",
    platform: "Spotify",
    status: "queued",
    scheduledAt: "2026-07-18T15:00:00Z",
  },
  {
    id: "q3",
    episodeId: "ep_6",
    episodeTitle: "Building an AI content strategist into your workflow",
    platform: "RSS",
    status: "scheduled",
    scheduledAt: "2026-07-19T09:00:00Z",
  },
];

export const demoAnalytics: AnalyticsPoint[] = Array.from({ length: 30 }).map(
  (_, i) => {
    const d = new Date("2026-06-18T00:00:00Z");
    d.setDate(d.getDate() + i);
    return {
      date: d.toISOString().slice(0, 10),
      downloads: 9000 + Math.round(Math.sin(i / 3) * 2000) + i * 180,
      watchTimeHours: 420 + Math.round(Math.cos(i / 4) * 80) + i * 6,
      ctr: 3.2 + (i % 7) * 0.15,
    };
  }
);

export const demoStrategist: StrategistReport = {
  episodeId: "ep_1",
  audienceSummary:
    "Primarily founders and operators aged 25–40 who consume long-form video podcasts for tactical fundraising and storytelling advice. High return rate from LinkedIn referrals.",
  contentScore: 86,
  viralityScore: 74,
  topQuotes: [
    "If a sentence could appear on any SaaS homepage, delete it.",
    "Start with the tension your customer lives in every day.",
    "Specificity is the only signal that survives.",
  ],
  suggestedThumbnails: [
    {
      title: "Tension first",
      concept: "Host close-up + bold overlay: “Stop pitching features”",
    },
    {
      title: "Metric proof",
      concept: "Split frame: vanity chart vs retention curve",
    },
  ],
  suggestedTitles: [
    "Stop sounding corporate: the Series A narrative that wins",
    "The fundraising story investors actually remember",
    "Retention is your narrative — here’s how to tell it",
  ],
  bestPublishingTime: "Tuesday 10:00 AM ET (peak returning listeners)",
  platformRecommendations: [
    {
      platform: "YouTube",
      reason: "Long-form narrative + high watch-time chapters",
      priority: "high",
    },
    {
      platform: "LinkedIn",
      reason: "Quote cards from top lines drive founder shares",
      priority: "high",
    },
    {
      platform: "Spotify",
      reason: "Audio-first commute audience for tactical episodes",
      priority: "medium",
    },
  ],
  contentImprovements: [
    "Tighten the first 90 seconds — cold open is 20s too long",
    "Add a mid-episode recap for chapter seekers",
    "End with one actionable checklist listeners can screenshot",
  ],
  potentialSponsors: [
    { name: "Notion", fit: "Founder ops & narrative docs" },
    { name: "Riverside", fit: "Remote recording for video podcasts" },
    { name: "Attio", fit: "CRM for founder networks" },
  ],
  futureEpisodeIdeas: [
    "Board update storytelling templates",
    "Post-mortem: pitches that almost closed",
    "Guest episode with a Series A operator on narrative QA",
  ],
  trendAnalysis:
    "Founder storytelling content is up week-over-week; clips with “anti-corporate” hooks outperform listicles. Pair this episode with a newsletter excerpt within 24 hours.",
};

export const showCovers = [
  { name: "Founder Frequency", accent: "hsl(173 55% 32%)" },
  { name: "Signal & Noise", accent: "hsl(200 40% 36%)" },
  { name: "After Hours Studio", accent: "hsl(25 30% 38%)" },
  { name: "Operator Office Hours", accent: "hsl(160 40% 30%)" },
  { name: "The Ship Log", accent: "hsl(220 18% 34%)" },
  { name: "Lattice Talks", accent: "hsl(185 45% 32%)" },
  { name: "Narrative Lab", accent: "hsl(35 28% 36%)" },
  { name: "Clip Theory", accent: "hsl(173 35% 28%)" },
];
