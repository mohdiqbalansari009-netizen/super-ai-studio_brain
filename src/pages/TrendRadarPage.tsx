import React, { useState } from 'react';
import { ArrowUpRight, ExternalLink, Flame, Loader2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TARGET_COUNTRIES, WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, TrendRadarResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const TrendRadarPage: React.FC = () => {
  const { profile, recordAiRequest, launchFactoryWithTopic } = useWorkspace();

  const [query, setQuery] = useState('AI video editing tools and creator workflows');
  const [country, setCountry] = useState(profile.targetCountry || 'Global');
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [format, setFormat] = useState<'both' | 'shorts' | 'long'>('both');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrendRadarResponse | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const countryObj = TARGET_COUNTRIES.find((c) => c.name === country) || TARGET_COUNTRIES[0];
    try {
      const { result: data } = await aiApi.trends({
        query,
        country: countryObj.name,
        regionCode: countryObj.code,
        language,
        format,
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Trend scan failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Viral Trend Radar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Powered by free-tier Gemini with live Google Search Grounding — zero paid APIs or
            YouTube Data API keys required. Verified web citations are always separated from AI
            opportunity predictions.
          </p>
        </div>

        <form onSubmit={handleScan} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Niche, Topic, or Keyword
              </label>
              <input
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., Personal finance for students, Cricket highlights breakdown..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {TARGET_COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Format Filter
              </label>
              <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 h-[42px]">
                {(['both', 'shorts', 'long'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`text-xs font-medium rounded-lg transition-colors ${
                      format === f
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {f === 'both' ? 'All' : f === 'shorts' ? 'Shorts' : 'Long'}
                  </button>
                ))}
              </div>
            </div>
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
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            <span>{loading ? 'Scanning Live Web Signals...' : 'Run Trend Scan'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
            <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              Live Web Grounding Summary · {country} · {language}
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
              {result.summary}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300 pt-2 border-t border-slate-200 dark:border-slate-800">
              Transparency Note: {result.distinctionNotice}
            </p>
          </div>

          {/* Chart: AI Opportunity Prediction */}
          {result.topics.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  AI-Predicted Opportunity Index (0–100)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  AI-modeled relative opportunity score across discovered topics (not official
                  YouTube search impressions).
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={result.topics.map((t, i) => ({
                      name: `Topic ${i + 1}`,
                      score: Math.min(100, Math.max(0, Number(t.opportunityPrediction || 0))),
                      fullTitle: t.title,
                    }))}
                    margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="score" fill="#6366F1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Topic Opportunity Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.topics.map((topic, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                      {idx + 1}. {topic.title}
                    </h4>
                    <span className="font-mono text-sm font-bold tabular-nums text-indigo-600 dark:text-cyan-400 shrink-0">
                      {topic.opportunityPrediction}/100
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {topic.format} · Intent: {topic.searchIntent} · Competition: {topic.competition}{' '}
                    · AI Prediction
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {topic.reasoning}
                  </p>
                  {topic.keywords.length > 0 && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                      Keywords: {topic.keywords.join(', ')}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">{topic.trendSignalType}</span>
                  <button
                    type="button"
                    onClick={() =>
                      launchFactoryWithTopic(
                        topic.title,
                        topic.format.toLowerCase().includes('short') ? 'shorts' : 'long'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
                  >
                    <span>Send to Factory</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Verified Live Search Grounding Sources */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Verified Live Search Grounding Sources
              </h3>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                $0 Free-Tier Web Grounding Active
              </span>
            </div>
            {result.verifiedWebSources.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No external citation links were returned for this query.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.verifiedWebSources.map((src, i) => (
                  <li key={i} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
                      {src.title}
                    </span>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline shrink-0"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
