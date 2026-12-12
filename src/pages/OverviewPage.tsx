import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clapperboard,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import { BRAND_ASSETS, WORKSPACE_MODULES } from '../lib/constants';
import { MODULE_ICONS } from '../components/LayoutShell';
import { useWorkspace } from '../hooks/useWorkspace';
import { VideoProject } from '../lib/types';

export const OverviewPage: React.FC = () => {
  const {
    profile,
    planLimits,
    projects,
    thumbnails,
    calendarItems,
    autopilotTasks,
    setActiveModule,
    removeProject,
    recordExport,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | 'shorts' | 'long'>('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesFormat = formatFilter === 'all' || p.format === formatFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.language.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [projects, formatFilter, searchQuery]);

  const exportProjectJson = (project: VideoProject) => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.slice(0, 40).replace(/[^a-zA-Z0-9_-]/g, '_') || 'project'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  const openTasksCount = autopilotTasks.filter((t) => !t.completed).length;

  return (
    <div className="space-y-8">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
              SUPER AI YOUTUBE · {planLimits.name}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Your Channel. Your AI. Your Growth.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Research real-time trends, generate complete 15-part Shorts and long-form production
              packages, design multilingual 16:9 and 9:16 thumbnails, and manage your publishing
              workflow from one installable workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveModule('video-factory')}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Clapperboard className="w-4 h-4" />
              <span>Open One Click Video Factory</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('ai-brain')}
              className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <span>Consult AI Creator Brain</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 relative min-h-[220px] bg-slate-900">
          {!heroImgFailed ? (
            <img
              src={BRAND_ASSETS.heroStudio}
              alt="Modern dark YouTube creator workstation with editing timeline and studio camera"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090D1A]/90 via-[#090D1A]/35 to-transparent flex flex-col justify-end p-6">
            <div className="text-xs text-cyan-300 font-medium">
              Active Channel Profile · {profile.preferredLanguage} · {profile.targetCountry}
            </div>
            <div className="text-lg font-display font-semibold text-white mt-1">
              {profile.channelName || 'Configure your channel in Settings'}
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              Niche: {profile.niche || 'Creator Growth'}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Workspace Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Saved Video Packages</div>
          <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {projects.length}
            <span className="text-sm font-normal text-slate-400"> / {planLimits.maxProjects}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Shorts & Long-form scripts
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">AI Requests Used</div>
          <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {profile.aiRequestsUsed}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {planLimits.aiRequestsPerMonth}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configurable monthly quota
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Saved Thumbnails</div>
          <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {thumbnails.length}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {planLimits.maxThumbnails}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            16:9 & 9:16 concepts
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pipeline & Autopilot</div>
          <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {calendarItems.length}
            <span className="text-sm font-normal text-slate-400"> · {openTasksCount} tasks</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Scheduled items & actions
          </div>
        </div>
      </section>

      {/* All 16 Modules Interactive Directory */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Creator Studio Modules
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Direct access to every AI production, localization, compliance, and growth workflow.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {WORKSPACE_MODULES.filter((m) => m.id !== 'overview').map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#11182C] hover:border-indigo-500/60 dark:hover:border-cyan-500/50 p-4 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500">{mod.group}</span>
                </div>
                <div>
                  <div className="font-display font-semibold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-cyan-300 transition-colors">
                    {mod.label}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Video Project Library */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Saved Production Library
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Search, filter, or export saved scripts and packages from Video Factory and Studios.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 min-h-[40px]"
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
              {(['all', 'shorts', 'long'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    formatFilter === fmt
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {fmt === 'all' ? 'All' : fmt === 'shorts' ? 'Shorts' : 'Long-Form'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {projects.length === 0
                ? 'No saved video packages yet'
                : 'No projects match your current filter'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Generate your first complete script, storyboard, voiceover, subtitles, and SEO pack in
              One Click Video Factory.
            </p>
            <button
              type="button"
              onClick={() => setActiveModule('video-factory')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              Create First Video Package
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                    {project.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span>{project.format === 'shorts' ? 'Shorts 9:16' : 'Long-Form 16:9'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.duration || 'Standard'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => exportProjectJson(project)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeProject(project.id)}
                    aria-label="Delete project"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
