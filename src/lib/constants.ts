import { LanguageOption, ModuleId, PlanLimits } from './types';

export const BRAND_ASSETS = {
  logo: '/src/assets/images/brand_logo_icon_1797072057587.jpg',
  heroStudio: '/src/assets/images/hero_studio_visual_1797072058207.jpg',
  thumbTech: '/src/assets/images/thumb_bg_tech_1797072058351.jpg',
  thumbCinematic: '/src/assets/images/thumb_bg_cinematic_1797072059585.jpg',
  thumbShorts: '/src/assets/images/thumb_bg_shorts_1797072059111.jpg',
} as const;

export const WORLD_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false, defaultRegion: 'United States' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', rtl: false, defaultRegion: 'India' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', rtl: true, defaultRegion: 'Pakistan' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true, defaultRegion: 'Saudi Arabia' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', rtl: false, defaultRegion: 'Bangladesh' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false, defaultRegion: 'Mexico' },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false, defaultRegion: 'France' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', rtl: false, defaultRegion: 'Germany' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', rtl: false, defaultRegion: 'Brazil' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', rtl: false, defaultRegion: 'Indonesia' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', rtl: false, defaultRegion: 'Turkey' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', rtl: false, defaultRegion: 'Taiwan' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', rtl: false, defaultRegion: 'Japan' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', rtl: false, defaultRegion: 'South Korea' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false, defaultRegion: 'Kazakhstan' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', rtl: false, defaultRegion: 'India' },
];

export const TARGET_COUNTRIES: Array<{ name: string; code: string }> = [
  { name: 'Global', code: 'US' },
  { name: 'India', code: 'IN' },
  { name: 'United States', code: 'US' },
  { name: 'Pakistan', code: 'PK' },
  { name: 'United Kingdom', code: 'GB' },
  { name: 'United Arab Emirates', code: 'AE' },
  { name: 'Saudi Arabia', code: 'SA' },
  { name: 'Bangladesh', code: 'BD' },
  { name: 'Indonesia', code: 'ID' },
  { name: 'Brazil', code: 'BR' },
  { name: 'Mexico', code: 'MX' },
  { name: 'Germany', code: 'DE' },
  { name: 'France', code: 'FR' },
  { name: 'Turkey', code: 'TR' },
  { name: 'Japan', code: 'JP' },
  { name: 'South Korea', code: 'KR' },
  { name: 'Canada', code: 'CA' },
];

export const PLAN_TIERS: PlanLimits[] = [
  {
    id: 'free',
    name: 'Zero-Cost Free Plan',
    audience: 'For every YouTube creator worldwide — zero billing, zero paid APIs',
    priceLabel: '$0 Forever (Active · Free-First)',
    aiRequestsPerMonth: 100,
    maxProjects: 200,
    maxThumbnails: 200,
    maxVideoAnalyses: 999,
    storageLimitMb: 500,
    exportsPerMonth: 999,
    availableAtLaunch: true,
  },
];

export interface NavItemConfig {
  id: ModuleId;
  label: string;
  shortLabel: string;
  group: 'Command' | 'Create' | 'Optimize' | 'Grow';
  description: string;
}

export const WORKSPACE_MODULES: NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Command Center',
    shortLabel: 'Home',
    group: 'Command',
    description: 'Workspace overview, quick launch, and saved production library',
  },
  {
    id: 'ai-brain',
    label: 'AI Creator Brain',
    shortLabel: 'AI Brain',
    group: 'Command',
    description: 'Central growth strategist with reasoned plans and confidence levels',
  },
  {
    id: 'trend-radar',
    label: 'Viral Trend Radar',
    shortLabel: 'Trends',
    group: 'Command',
    description: 'Live web-grounded trend discovery by country, language, and format',
  },
  {
    id: 'video-factory',
    label: 'One Click Video Factory',
    shortLabel: 'Factory',
    group: 'Create',
    description: 'Complete 15-part exportable YouTube video production package',
  },
  {
    id: 'shorts-studio',
    label: 'Shorts Studio',
    shortLabel: 'Shorts',
    group: 'Create',
    description: 'Vertical 9:16 workflow for 15–180s hooks, scenes, and captions',
  },
  {
    id: 'long-studio',
    label: 'Long Video Studio',
    shortLabel: 'Long Video',
    group: 'Create',
    description: '16:9 chapters, timestamps, B-roll plan, and long-form scripts',
  },
  {
    id: 'smart-editor',
    label: 'Smart Video Editor',
    shortLabel: 'Editor',
    group: 'Create',
    description: 'Real video upload validator, silence detector, and AI cut advisor',
  },
  {
    id: 'thumbnail-lab',
    label: 'Thumbnail Lab',
    shortLabel: 'Thumbnails',
    group: 'Optimize',
    description: '3 concepts per video, live 16:9 & 9:16 Canvas studio, PNG export',
  },
  {
    id: 'seo-master',
    label: 'SEO Master',
    shortLabel: 'SEO',
    group: 'Optimize',
    description: 'Search intent, non-clickbait titles, tags, and metadata audit',
  },
  {
    id: 'language-studio',
    label: 'Global Language Studio',
    shortLabel: 'Languages',
    group: 'Optimize',
    description: '16+ world languages with UTF-8, Arabic/Urdu RTL, and subtitle translation',
  },
  {
    id: 'content-dna',
    label: 'Content DNA Scanner',
    shortLabel: 'Content DNA',
    group: 'Optimize',
    description: 'Originality checks against past ideas and reused-content advisories',
  },
  {
    id: 'copyright-risk',
    label: 'Copyright Risk Assistant',
    shortLabel: 'Copyright',
    group: 'Optimize',
    description: 'Advisory licensing checklist for music, footage, and attribution',
  },
  {
    id: 'channel-analytics',
    label: 'Channel Analytics',
    shortLabel: 'Analytics',
    group: 'Grow',
    description: 'Official YouTube API integration with transparent Demo sandbox',
  },
  {
    id: 'autopilot',
    label: 'Creator Autopilot',
    shortLabel: 'Autopilot',
    group: 'Grow',
    description: 'Daily tasks, weekly focus, and explicit user-approved publish drafts',
  },
  {
    id: 'growth-report',
    label: 'Growth Report',
    shortLabel: 'Report',
    group: 'Grow',
    description: 'Separates measured channel/workspace results from AI suggestions',
  },
  {
    id: 'content-calendar',
    label: 'Content Calendar',
    shortLabel: 'Calendar',
    group: 'Grow',
    description: 'Schedule Shorts and long-form shoots with approval gates',
  },
  {
    id: 'settings',
    label: 'Settings & Account',
    shortLabel: 'Settings',
    group: 'Grow',
    description: 'Account, theme, PWA install, plan limits, and API integration status',
  },
];

export const THUMBNAIL_PRESETS = [
  {
    id: 'tech-indigo',
    name: 'Tech Neon Slate',
    bgImage: BRAND_ASSETS.thumbTech,
    accent: '#22D3EE',
    secondary: '#8B5CF6',
    overlay: 'rgba(9, 13, 26, 0.42)',
  },
  {
    id: 'cinema-amber',
    name: 'Cinematic Depth',
    bgImage: BRAND_ASSETS.thumbCinematic,
    accent: '#F59E0B',
    secondary: '#38BDF8',
    overlay: 'rgba(10, 14, 24, 0.45)',
  },
  {
    id: 'shorts-pulse',
    name: 'Vertical Prism',
    bgImage: BRAND_ASSETS.thumbShorts,
    accent: '#A78BFA',
    secondary: '#06B6D4',
    overlay: 'rgba(9, 13, 26, 0.36)',
  },
] as const;

export function isRtlLanguage(langName: string): boolean {
  const normalized = langName.toLowerCase();
  return (
    normalized.includes('arabic') ||
    normalized.includes('urdu') ||
    normalized.includes('العربية') ||
    normalized.includes('اردو')
  );
}
