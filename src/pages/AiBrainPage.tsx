import React, { useState } from 'react';
import { ArrowUpRight, Brain, Loader2 } from 'lucide-react';
import { WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, BrainResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const AiBrainPage: React.FC = () => {
  const { profile, projects, recordAiRequest, launchFactoryWithTopic } = useWorkspace();

  const [goal, setGoal] = useState(
    'Grow from 0 to 10,000 engaged subscribers in 90 days using a sustainable mix of 3 Shorts and 1 Long-Form video per week.'
  );
  const [niche, setNiche] = useState(profile.niche || 'Tech & Creator Education');
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [formatFocus, setFormatFocus] = useState('Both Shorts & Long-Form');
  const [channelStatsSummary, setChannelStatsSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BrainResponse | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { result: data } = await aiApi.brain({
        goal,
        niche,
        language,
        formatFocus,
        channelStatsSummary,
        recentProjects: projects.slice(0, 8).map((p) => `${p.title} (${p.format})`),
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run AI Creator Brain.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              AI Creator Brain
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Central growth strategist. Provides transparent reasoning, confidence levels, and a
              7-day plan without ever inventing channel analytics.
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Workspace memory: {projects.length} saved projects
          </div>
        </div>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Creator Goal or Strategic Question
            </label>
            <textarea
              rows={3}
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., How should I transition from Shorts-only viewers to 10-minute tutorials without hurting retention?"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Channel Niche
              </label>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Primary Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name} ({l.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Format Focus
              </label>
              <select
                value={formatFocus}
                onChange={(e) => setFormatFocus(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option>Both Shorts & Long-Form</option>
                <option>YouTube Shorts Focus (9:16)</option>
                <option>Long-Form Video Focus (16:9)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Optional Real Channel Performance Notes (Paste real YouTube Studio numbers if desired)
            </label>
            <input
              type="text"
              value={channelStatsSummary}
              onChange={(e) => setChannelStatsSummary(e.target.value)}
              placeholder="Leave blank if starting fresh — AI will never fabricate channel analytics."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            <span>{loading ? 'Analyzing Strategy...' : 'Generate Growth Strategy'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
            <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
              Executive Strategy Brief
            </div>
            <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">
              {result.executiveSummary}
            </p>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Data Basis: {result.dataBasisNote}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Strategic Pillars & Reasoning
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.strategyPillars.map((pillar, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-sm text-slate-900 dark:text-white">
                        {idx + 1}. {pillar.title}
                      </div>
                      <span className="text-xs font-medium text-indigo-600 dark:text-cyan-400 whitespace-nowrap">
                        Confidence: {pillar.confidence}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{pillar.action}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Why: {pillar.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recommended Video Topics
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.recommendedTopics.map((item, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {item.topic}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.format} · Confidence: {item.confidence}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          launchFactoryWithTopic(
                            item.topic,
                            item.format.toLowerCase().includes('short') ? 'shorts' : 'long'
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        <span>Produce</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Hook: {item.hookIdea}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.whyItWorks}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              7-Day Content Execution Plan
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Day</th>
                    <th className="py-2.5 pr-4 font-medium">Format</th>
                    <th className="py-2.5 pr-4 font-medium">Focus</th>
                    <th className="py-2.5 font-medium">Deliverable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {result.weeklyPlan.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                        {row.day}
                      </td>
                      <td className="py-3 pr-4 text-xs text-indigo-600 dark:text-cyan-400 whitespace-nowrap">
                        {row.format}
                      </td>
                      <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{row.focus}</td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">{row.deliverable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
