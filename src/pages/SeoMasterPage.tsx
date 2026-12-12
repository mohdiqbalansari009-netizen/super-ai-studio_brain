import React, { useState } from 'react';
import { Check, Copy, Loader2, Search } from 'lucide-react';
import { isRtlLanguage, WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, SeoMasterResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const SeoMasterPage: React.FC = () => {
  const { profile, recordAiRequest } = useWorkspace();

  const [topic, setTopic] = useState('Best Budget Microphone Setup for Home YouTube Studio');
  const [currentTitle, setCurrentTitle] = useState('');
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [format, setFormat] = useState<'shorts' | 'long'>('long');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SeoMasterResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { result: data } = await aiApi.seo({ topic, currentTitle, language, format });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SEO optimization failed.');
    } finally {
      setLoading(false);
    }
  };

  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            SEO Master
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Craft high-CTR, policy-safe YouTube titles, descriptions, tags, hashtags, search intent
            mapping, and anti-keyword-stuffing quality checks.
          </p>
        </div>

        <form onSubmit={handleOptimize} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Video Topic / Core Subject
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Existing Draft Title (Optional — for Audit)
              </label>
              <input
                type="text"
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
                placeholder="Paste your current title to benchmark..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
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
                Format
              </label>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 h-[42px]">
                {(['long', 'shorts'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`text-xs font-semibold rounded-lg transition-colors ${
                      format === f
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f === 'long' ? 'Long-Form' : 'Shorts'}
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
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Optimizing Metadata...' : 'Generate SEO Package'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6" dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                  Primary Recommended Title · Search Intent: {result.searchIntent}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {result.primarySeoTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => copy('primary', result.primarySeoTitle)}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-500 shrink-0"
              >
                {copiedKey === 'primary' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'primary' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Title Variations
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.titleVariations.map((v, i) => (
                  <div key={i} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {v.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{v.angle}</div>
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {v.characterCount} chars
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Optimized Video Description
                </h3>
                <button
                  type="button"
                  onClick={() => copy('desc', result.description)}
                  className="text-xs text-indigo-600 dark:text-cyan-400 hover:underline"
                >
                  {copiedKey === 'desc' ? 'Copied' : 'Copy Description'}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
                {result.description}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Keywords, Tags & Metadata Quality Audit
              </h3>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Search Keywords:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {result.searchKeywords.join(', ')}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Tags: </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {result.tags.join(', ')}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Hashtags:{' '}
                  </span>
                  <span className="text-indigo-600 dark:text-cyan-400">
                    {result.hashtags.join(' ')}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                {result.qualityChecks.map((qc, i) => (
                  <div key={i} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {qc.check}
                      </span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        {qc.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{qc.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
