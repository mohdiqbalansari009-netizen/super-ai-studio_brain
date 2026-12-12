import { IntegrationStatusMap } from '../lib/types';

export interface FreeTierLimitEvent {
  code: string;
  message: string;
  retryAfterSeconds?: number;
}

type LimitListener = (event: FreeTierLimitEvent) => void;
const limitListeners = new Set<LimitListener>();

export function subscribeFreeTierLimit(listener: LimitListener): () => void {
  limitListeners.add(listener);
  return () => {
    limitListeners.delete(listener);
  };
}

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = typeof payload?.code === 'string' ? payload.code : undefined;
    const retryAfterSeconds =
      typeof payload?.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : undefined;
    const message =
      typeof payload?.error === 'string'
        ? payload.error
        : response.status === 429
          ? 'Free-tier AI rate limit reached. Please wait a moment and try again. Local browser tools remain fully available at $0.'
          : `Request failed with status ${response.status}`;

    if (
      response.status === 429 ||
      code === 'FREE_TIER_RATE_LIMIT' ||
      code === 'FREE_TIER_QUOTA_EXCEEDED' ||
      code === 'GEMINI_NOT_CONFIGURED'
    ) {
      limitListeners.forEach((fn) =>
        fn({
          code: code || 'FREE_TIER_RATE_LIMIT',
          message,
          retryAfterSeconds,
        })
      );
    }

    throw new ApiError(message, response.status, code, retryAfterSeconds);
  }
  return payload as T;
}

export async function fetchIntegrationStatus(): Promise<IntegrationStatusMap> {
  const response = await fetch('/api/integrations/status');
  if (!response.ok) {
    throw new Error('Could not verify server integration status.');
  }
  const data = await response.json();
  return data.integrations as IntegrationStatusMap;
}

export const aiApi = {
  brain: (body: {
    goal: string;
    niche: string;
    language: string;
    formatFocus: string;
    channelStatsSummary: string;
    recentProjects: string[];
  }) => postJson<{ result: BrainResponse }>('/api/ai/brain', body),

  trends: (body: {
    query: string;
    country: string;
    regionCode: string;
    language: string;
    format: 'both' | 'shorts' | 'long';
  }) => postJson<{ result: TrendRadarResponse }>('/api/ai/trends', body),

  videoFactory: (body: {
    topic: string;
    format: 'shorts' | 'long';
    language: string;
    country: string;
    duration: string;
    style: string;
    audience: string;
  }) => postJson<{ result: import('../lib/types').VideoFactoryPackage }>('/api/ai/video-factory', body),

  shorts: (body: {
    topic: string;
    durationSeconds: number;
    language: string;
    style: string;
  }) => postJson<{ result: ShortsStudioResponse }>('/api/ai/shorts', body),

  longVideo: (body: {
    topic: string;
    durationMinutes: number;
    language: string;
    style: string;
  }) => postJson<{ result: LongVideoResponse }>('/api/ai/long-video', body),

  editorAnalyze: (body: {
    fileName: string;
    format: string;
    durationSeconds: number;
    width: number;
    height: number;
    silenceSegments: Array<{ start: number; end: number; duration: number }>;
    openingEnergy: number;
    averageEnergy: number;
    creatorGoal: string;
  }) => postJson<{ result: SmartEditorAnalysis }>('/api/ai/editor-analyze', body),

  thumbnails: (body: {
    topic: string;
    language: string;
    aspectRatio: '16:9' | '9:16';
  }) => postJson<{ result: ThumbnailLabResponse }>('/api/ai/thumbnails', body),

  seo: (body: {
    topic: string;
    currentTitle: string;
    language: string;
    format: 'shorts' | 'long';
  }) => postJson<{ result: SeoMasterResponse }>('/api/ai/seo', body),

  translate: (body: {
    sourceText: string;
    titleText: string;
    descriptionText: string;
    targetLanguage: string;
    targetRegion: string;
    contentType: string;
  }) => postJson<{ result: TranslationResponse }>('/api/ai/translate', body),

  contentDna: (body: { newIdea: string; previousIdeas: string[] }) =>
    postJson<{ result: ContentDnaResponse }>('/api/ai/content-dna', body),

  copyrightCheck: (body: {
    musicSource: string;
    footageSource: string;
    imageSource: string;
    videoContext: string;
  }) => postJson<{ result: CopyrightResponse }>('/api/ai/copyright-check', body),

  autopilot: (body: {
    niche: string;
    unfinishedProjects: string[];
    scheduledItems: string[];
    audienceRegion: string;
  }) => postJson<{ result: AutopilotResponse }>('/api/ai/autopilot', body),

  growthReport: (body: {
    dataSource: string;
    measuredStats: string;
    niche: string;
  }) => postJson<{ result: GrowthReportAiResponse }>('/api/ai/growth-report', body),
};

export interface BrainResponse {
  executiveSummary: string;
  dataBasisNote: string;
  strategyPillars: Array<{
    title: string;
    action: string;
    reason: string;
    confidence: string;
  }>;
  recommendedTopics: Array<{
    topic: string;
    format: string;
    hookIdea: string;
    whyItWorks: string;
    confidence: string;
  }>;
  weeklyPlan: Array<{
    day: string;
    focus: string;
    format: string;
    deliverable: string;
  }>;
}

export interface TrendRadarResponse {
  summary: string;
  topics: Array<{
    title: string;
    format: string;
    searchIntent: string;
    competition: string;
    opportunityPrediction: number;
    keywords: string[];
    reasoning: string;
    trendSignalType: string;
  }>;
  verifiedWebSources: Array<{ title: string; url: string }>;
  distinctionNotice: string;
}

export interface ShortsStudioResponse {
  hooks: Array<{ angle: string; spokenLine: string; onScreenText: string }>;
  retentionBoosters: string[];
  scenes: Array<{
    timeRange: string;
    visual9x16: string;
    spokenText: string;
    patternInterrupt: string;
  }>;
  voiceoverText: string;
  captionsSrt: string;
  seoTitle: string;
  seoDescription: string;
  hashtags: string[];
  coverConcept: {
    headline: string;
    visualDirection: string;
    safeZoneTip: string;
  };
}

export interface LongVideoResponse {
  introScript: string;
  chapters: Array<{
    timestamp: string;
    title: string;
    keyPoints: string;
    bRollSuggestion: string;
  }>;
  fullScript: string;
  outroScript: string;
  bRollShotList: string[];
  voiceoverNotes: string;
  subtitlesSrt: string;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
}

export interface SmartEditorAnalysis {
  openingDiagnosis: string;
  weakOpeningFlag: boolean;
  pacingSummary: string;
  recommendedCuts: Array<{ timeRange: string; action: string; reason: string }>;
  editingRecommendations: string[];
  captionTemplateSrt: string;
}

export interface ThumbnailLabResponse {
  concepts: Array<{
    styleName: string;
    headline: string;
    subheadline: string;
    paletteAccent: string;
    layoutNotes: string;
    detailedImagePrompt: string;
    abTestHypothesis: string;
  }>;
}

export interface SeoMasterResponse {
  primarySeoTitle: string;
  titleVariations: Array<{ title: string; angle: string; characterCount: number }>;
  description: string;
  searchKeywords: string[];
  tags: string[];
  hashtags: string[];
  searchIntent: string;
  qualityChecks: Array<{ check: string; status: string; note: string }>;
}

export interface TranslationResponse {
  translatedTitle: string;
  translatedDescription: string;
  translatedScript: string;
  regionalAdaptations: string[];
  regionalTopicIdeas: string[];
  reviewNotes: string;
}

export interface ContentDnaResponse {
  similarityAssessment: string;
  overlapLevel: string;
  repeatedPatterns: string[];
  originalityUpgrades: string[];
  reusedContentWarnings: string[];
  advisoryDisclaimer: string;
}

export interface CopyrightResponse {
  overallAdvisoryLevel: string;
  assetReviews: Array<{
    assetCategory: string;
    riskIndicator: string;
    consideration: string;
    recommendedAction: string;
  }>;
  attributionGuidance: string[];
  verificationChecklist: string[];
  legalDisclaimer: string;
}

export interface AutopilotResponse {
  dailyTasks: Array<{
    title: string;
    priority: string;
    category: string;
    reason: string;
  }>;
  weeklyFocus: string;
  schedulingWindowNote: string;
  contentOpportunities: string[];
}

export interface GrowthReportAiResponse {
  reportTitle: string;
  measuredObservations: string[];
  aiSuggestions: Array<{
    area: string;
    recommendation: string;
    expectedImpact: string;
  }>;
  nextActions: string[];
}
