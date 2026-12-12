import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Brain,
  CalendarDays,
  Clapperboard,
  Dna,
  FileBarChart2,
  Film,
  Flame,
  Globe2,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  Moon,
  Scissors,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { WORKSPACE_MODULES } from '../lib/constants';
import { ModuleId } from '../lib/types';
import { useWorkspace } from '../hooks/useWorkspace';
import { BrandLogo } from './BrandLogo';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

export const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  'ai-brain': Brain,
  'trend-radar': Flame,
  'video-factory': Clapperboard,
  'channel-analytics': BarChart3,
  'shorts-studio': Video,
  'long-studio': Film,
  'smart-editor': Scissors,
  'thumbnail-lab': ImageIcon,
  'seo-master': Search,
  'language-studio': Globe2,
  'content-dna': Dna,
  'copyright-risk': ShieldAlert,
  autopilot: Bot,
  'growth-report': FileBarChart2,
  'content-calendar': CalendarDays,
  settings: Settings,
};

interface LayoutShellProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  children: React.ReactNode;
}

const GROUPS: Array<'Command' | 'Create' | 'Optimize' | 'Grow'> = [
  'Command',
  'Create',
  'Optimize',
  'Grow',
];

const MOBILE_TABS: Array<{ id: ModuleId | 'drawer'; label: string }> = [
  { id: 'overview', label: 'Home' },
  { id: 'video-factory', label: 'Factory' },
  { id: 'ai-brain', label: 'AI Brain' },
  { id: 'trend-radar', label: 'Trends' },
  { id: 'drawer', label: 'All Tools' },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({ theme, toggleTheme, children }) => {
  const {
    activeModule,
    setActiveModule,
    user,
    profile,
    planLimits,
    aiLimitNotice,
    dismissAiLimitNotice,
    signInWithGoogle,
  } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentModuleMeta =
    WORKSPACE_MODULES.find((m) => m.id === activeModule) || WORKSPACE_MODULES[0];

  const handleNavigate = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090D1A] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0C1224] sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center gap-3">
          <BrandLogo size={36} />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
              SUPER AI YOUTUBE
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Creator Growth Platform
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Workspace modules">
          {GROUPS.map((group) => (
            <div key={group} className="space-y-1">
              <div className="px-3 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {group}
              </div>
              {WORKSPACE_MODULES.filter((m) => m.group === group).map((item) => {
                const Icon = MODULE_ICONS[item.id];
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <PWAInstallButton />
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-600 dark:text-cyan-300 flex items-center justify-center text-xs font-semibold shrink-0">
                {(profile.displayName || 'C').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {profile.displayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user ? 'Spark Cloud Sync' : 'IndexedDB Local'}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-8 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#090D1A]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandLogo size={28} />
            </div>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {currentModuleMeta.group}
              </span>
              <span className="hidden sm:inline text-slate-400 dark:text-slate-600">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {currentModuleMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch theme"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!user ? (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('video-factory')}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Clapperboard className="w-3.5 h-3.5" />
                <span>New Video</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-5">
          {aiLimitNotice && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 flex items-start justify-between gap-3 text-sm text-amber-800 dark:text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    Free AI Tier Limit Reached ($0 Billing Protection Active)
                  </div>
                  <p className="text-xs leading-relaxed">
                    {aiLimitNotice.message}
                    {typeof aiLimitNotice.retryAfterSeconds === 'number' &&
                    aiLimitNotice.retryAfterSeconds > 0
                      ? ` Suggested retry in ${aiLimitNotice.retryAfterSeconds}s.`
                      : ''}{' '}
                    All local browser tools (FFmpeg.wasm Video Editor, Canvas Thumbnail Lab,
                    IndexedDB Projects, CSV Analytics, and Calendar) remain 100% available offline
                    and free.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissAiLimitNotice}
                aria-label="Dismiss free tier limit notice"
                className="p-1.5 rounded-lg hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!aiLimitNotice && profile.aiRequestsUsed >= planLimits.aiRequestsPerMonth && (
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-800 dark:text-cyan-200 flex items-center justify-between gap-3">
              <span>
                You have reached your soft monthly tracker ({profile.aiRequestsUsed} /{' '}
                {planLimits.aiRequestsPerMonth} free AI runs). Billing is permanently disabled; free
                AI calls continue subject only to Google Gemini free-tier RPM/daily limits.
              </span>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0C1224]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const isDrawer = tab.id === 'drawer';
            const active = isDrawer ? mobileMenuOpen : activeModule === tab.id;
            const Icon = isDrawer ? LayoutGrid : MODULE_ICONS[tab.id as ModuleId];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (isDrawer) {
                    setMobileMenuOpen((v) => !v);
                  } else {
                    handleNavigate(tab.id as ModuleId);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active
                    ? 'text-indigo-600 dark:text-cyan-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Full Tools Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] rounded-t-3xl bg-white dark:bg-[#10172B] border-t border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto my-3" />
            <div className="px-5 pb-3 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  All 16 Creator Modules
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  SUPER AI YOUTUBE workspace tools
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close tools menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-5">
              {GROUPS.map((group) => (
                <div key={group} className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                    {group}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {WORKSPACE_MODULES.filter((m) => m.group === group).map((item) => {
                      const Icon = MODULE_ICONS[item.id];
                      const active = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-xl text-left text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-500'
                              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="pt-2">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};
