export type ModuleId =
  | 'overview'
  | 'ai-brain'
  | 'trend-radar'
  | 'video-factory'
  | 'channel-analytics'
  | 'shorts-studio'
  | 'long-studio'
  | 'smart-editor'
  | 'thumbnail-lab'
  | 'seo-master'
  | 'language-studio'
  | 'content-dna'
  | 'copyright-risk'
  | 'autopilot'
  | 'growth-report'
  | 'content-calendar'
  | 'settings';

export type PlanTier = 'free';

export interface PlanLimits {
  id: PlanTier;
  name: string;
  audience: string;
  priceLabel: string;
  aiRequestsPerMonth: number;
  maxProjects: number;
  maxThumbnails: number;
  maxVideoAnalyses: number;
  storageLimitMb: number;
  exportsPerMonth: number;
  availableAtLaunch: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  plan: PlanTier;
  niche: string;
  channelName: string;
  channelHandle: string;
  preferredLanguage: string;
  targetCountry: string;
  aiRequestsUsed: number;
  projectsCount: number;
  thumbnailsCount: number;
  exportsCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoryboardScene {
  sceneNumber: number;
  timecode: string;
  visualAction: string;
  cameraAndFraming: string;
  audioCue: string;
}

export interface ThumbnailConceptItem {
  style: string;
  headlineText: string;
  visualLayout: string;
  colorDirection: string;
}

export interface VideoFactoryPackage {
  originalConcept: string;
  openingHook: string;
  completeScript: string;
  storyboard: StoryboardScene[];
  imagePrompts: string[];
  videoPrompts: string[];
  voiceoverScript: string;
  subtitlesSrt: string;
  backgroundMusicSuggestions: string[];
  titleOptions: string[];
  description: string;
  hashtags: string[];
  tags: string[];
  thumbnailConcepts: ThumbnailConceptItem[];
  productionChecklist: string[];
}

export interface VideoProject {
  id: string;
  ownerId: string;
  title: string;
  topic: string;
  format: 'shorts' | 'long';
  language: string;
  country: string;
  duration: string;
  style: string;
  audience: string;
  status: 'draft' | 'in_progress' | 'ready' | 'published';
  concept: string;
  hook: string;
  script: string;
  storyboardSummary: string;
  voiceover: string;
  subtitlesSrt: string;
  description: string;
  titleOptions: string[];
  tags: string[];
  hashtags: string[];
  musicSuggestions: string[];
  imagePrompts: string[];
  videoPrompts: string[];
  thumbnailConcepts: string[];
  checklist: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedThumbnail {
  id: string;
  ownerId: string;
  projectTitle: string;
  headline: string;
  subheadline: string;
  aspectRatio: '16:9' | '9:16';
  language: string;
  visualStyle: string;
  themeId: string;
  promptText: string;
  abHypothesis: string;
  createdAt: string;
}

export interface CalendarItem {
  id: string;
  ownerId: string;
  title: string;
  format: 'shorts' | 'long';
  scheduledDate: string;
  scheduledTime: string;
  status:
    | 'idea'
    | 'scripting'
    | 'filming'
    | 'editing'
    | 'scheduled'
    | 'approved_to_publish';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface GrowthReportRecord {
  id: string;
  ownerId: string;
  title: string;
  dataSource: 'demo' | 'connected_youtube' | 'workspace_activity';
  summary: string;
  recommendations: string[];
  createdAt: string;
}

export interface AutopilotTask {
  id: string;
  ownerId: string;
  title: string;
  category: 'daily' | 'weekly' | 'opportunity' | 'publishing_draft';
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  dueDate: string;
  reason: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationStatusItem {
  active: boolean;
  detail: string;
  model?: string;
  tier?: string;
}

export interface IntegrationStatusMap {
  geminiFreeTier: IntegrationStatusItem;
  indexedDbLocalStorage: IntegrationStatusItem;
  ffmpegWasmBrowser: IntegrationStatusItem;
  thumbnailCanvasEngine: IntegrationStatusItem;
  firebaseSparkOptional: IntegrationStatusItem;
}

export interface ImportedChannelVideoRow {
  title: string;
  views: number;
  watchTimeHours: number;
  subscribersDelta: number;
  ctrPercent?: number;
  avgViewDuration?: string;
}

export interface ImportedChannelAnalytics {
  sourceLabel: string;
  importedAt: string;
  totalViews: number;
  totalWatchHours: number;
  totalSubscribersDelta: number;
  videos: ImportedChannelVideoRow[];
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  rtl: boolean;
  defaultRegion: string;
}
