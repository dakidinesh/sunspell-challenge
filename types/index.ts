export type EpisodeStatus =
  | "uploading"
  | "processing"
  | "ready"
  | "published";

export type MediaType = "video" | "audio" | "show";

export type AiAssetType =
  | "transcript"
  | "chapters"
  | "show_notes"
  | "titles"
  | "descriptions"
  | "seo_keywords"
  | "blog_post"
  | "twitter_thread"
  | "linkedin_post"
  | "newsletter"
  | "youtube_description"
  | "hashtags"
  | "clips"
  | "timestamps";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  plan: "starter" | "pro" | "studio" | "enterprise";
}

export interface Project {
  id: string;
  name: string;
  description: string;
  coverGradient: string;
  episodeCount: number;
  storageUsedGb: number;
  updatedAt: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface EpisodeChapter {
  start: number;
  end: number;
  title: string;
  summary?: string;
}

export interface EpisodeSummary {
  tldr: string;
  keyPoints: string[];
  topics: string[];
}

export type YoutubePrivacyStatus = "private" | "unlisted" | "public";

export type YoutubeUploadStatus =
  | "idle"
  | "connecting"
  | "downloading"
  | "uploading"
  | "finalizing"
  | "ready"
  | "failed";

export interface Episode {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: EpisodeStatus;
  mediaType: MediaType;
  durationSeconds: number;
  publishedAt?: string;
  createdAt: string;
  thumbnailGradient: string;
  downloads: number;
  fileName?: string;
  mediaUrl?: string | null;
  summary?: EpisodeSummary | null;
  transcript?: string | null;
  transcriptSegments?: TranscriptSegment[];
  chapters?: EpisodeChapter[];
  aiAssets?: Partial<Record<AiAssetType, string>> | null;
  strategistReport?: StrategistReport | null;
  youtubeVideoId?: string | null;
  youtubeUrl?: string | null;
  youtubePrivacy?: YoutubePrivacyStatus | null;
  youtubeUploadStatus?: YoutubeUploadStatus;
  youtubeUploadError?: string | null;
  youtubeUploadedAt?: string | null;
}

export interface ActivityItem {
  id: string;
  type: "published" | "processed" | "ai" | "upload" | "scheduled";
  message: string;
  time: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  time: string;
}

export interface PublishingJob {
  id: string;
  episodeId: string;
  episodeTitle: string;
  platform: "YouTube" | "Spotify" | "Apple" | "RSS";
  status: "queued" | "scheduled" | "publishing" | "published" | "failed";
  scheduledAt: string;
}

export interface AnalyticsPoint {
  date: string;
  downloads: number;
  watchTimeHours: number;
  ctr: number;
}

export interface StrategistReport {
  episodeId: string;
  audienceSummary: string;
  contentScore: number;
  viralityScore: number;
  topQuotes: string[];
  suggestedThumbnails: { title: string; concept: string }[];
  suggestedTitles: string[];
  bestPublishingTime: string;
  platformRecommendations: { platform: string; reason: string; priority: "high" | "medium" | "low" }[];
  contentImprovements: string[];
  potentialSponsors: { name: string; fit: string }[];
  futureEpisodeIdeas: string[];
  trendAnalysis: string;
}

export interface DashboardStats {
  episodesPublished: number;
  monthlyDownloads: number;
  growthPercent: number;
  revenue: number;
  storageUsedGb: number;
  storageLimitGb: number;
}

export type ClipExportStatus =
  | "idle"
  | "queued"
  | "downloading"
  | "processing"
  | "uploading"
  | "ready"
  | "failed";

export interface ViralClipSuggestion {
  title: string;
  start_time: number;
  end_time: number;
  duration?: number;
  virality_score: number;
  retention_score: number;
  hook: string;
  reason: string;
  emotion: string;
  topic: string;
  hashtags: string[];
  youtube_title: string;
  description: string;
  best_quote: string;
}

export interface Clip {
  id: string;
  episodeId: string;
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  viralityScore: number;
  retentionScore: number;
  hook: string;
  reason: string;
  emotion: string;
  topic: string;
  hashtags: string[];
  youtubeTitle: string;
  description: string;
  bestQuote: string;
  exportedVideoUrl: string | null;
  exportStatus: ClipExportStatus;
  exportError?: string | null;
  youtubeVideoId: string | null;
  youtubeUrl: string | null;
  youtubePrivacy: YoutubePrivacyStatus | null;
  youtubeUploadStatus: YoutubeUploadStatus;
  youtubeUploadError: string | null;
  youtubeUploadedAt: string | null;
  createdAt: string;
}

export type ThumbnailSourceType = "episode" | "clip";

export interface ThumbnailConcept {
  id: string;
  sourceType: ThumbnailSourceType;
  episodeId: string | null;
  clipId: string | null;
  conceptTitle: string;
  thumbnailText: string;
  visualDescription: string;
  emotion: string;
  facialExpression: string;
  backgroundIdea: string;
  colorPalette: string;
  whyItWorks: string;
  ctrPrediction: number;
  targetAudience: string;
  createdAt: string;
  images?: ThumbnailImage[];
}

export interface ThumbnailImage {
  id: string;
  conceptId: string;
  imageUrl: string;
  prompt: string;
  favorite: boolean;
  createdAt: string;
}

export type CommentCategory =
  | "praise"
  | "question"
  | "suggestion"
  | "complaint"
  | "bug_report"
  | "discussion"
  | "spam";

export interface YouTubeComment {
  id: string;
  youtubeCommentId: string;
  youtubeVideoId: string;
  authorName: string;
  authorChannelId: string | null;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: string;
  updatedAtYt: string | null;
  parentCommentId: string | null;
  isChannelOwner: boolean;
  category: CommentCategory | null;
  createdAt: string;
}

export interface AudienceInsightTopComment {
  commentId: string;
  reason: string;
  category: string;
  score: number;
}

export interface AudienceInsight {
  id: string;
  youtubeVideoId: string;
  summary: string;
  positivePercentage: number;
  neutralPercentage: number;
  negativePercentage: number;
  mostLoved: string[];
  complaints: string[];
  questions: string[];
  featureRequests: string[];
  recommendations: string[];
  topComments: AudienceInsightTopComment[];
  generatedAt: string;
}

export interface YoutubeUploadedVideo {
  youtubeVideoId: string;
  title: string;
  source: "clip" | "episode";
  sourceId: string;
  youtubeUrl: string | null;
  uploadedAt: string | null;
}
