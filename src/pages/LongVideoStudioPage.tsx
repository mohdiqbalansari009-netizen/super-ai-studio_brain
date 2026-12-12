import React, { useState } from 'react';
import { Check, Copy, Download, Film, Loader2, Save } from 'lucide-react';
import { isRtlLanguage, WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, LongVideoResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const LongVideoStudioPage: React.FC = () => {
  const { profile, recordAiRequest, addProject, recordExport } = useWorkspace();

  const [topic, setTopic] = useState('How to Build a Faceless Multilingual YouTube Channel from Scratch');
  const [durationMinutes, setDurationMinutes] = useState(12);
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [style, setStyle] = useState('Documentary & Deep Dive');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LongVideoResponse | null>(null);
  const [copiedChapters, setCopiedChapters] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const { result: data } = await aiApi.longVideo({
        topic,
        durationMinutes,
        language,
        style,
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Long Video Studio generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const copyChapters = async () => {
    if (!result) return;
    const text = result.chapters.map((c) => `${c.timestamp} ${c.title}`).join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedChapters(true);
    setTimeout(() => setCopiedChapters(false), 1800);
  };

  const handleSave = async () => {
    if (!result) return;
    await addProject({
      title: result.seoTitle || topic,
      topic,
      format: 'long',
      language,
      country: profile.targetCountry || 'Global',
      duration: `${durationMinutes} min`,
      style,
      audience: 'Long-form YouTube viewers',
      status: 'ready',
      concept: result.introScript.slice(0, 600),
      hook: result.introScript,
      script: result.fullScript,
      storyboardSummary: result.chapters
        .map((c) => `${c.timestamp} ${c.title}: ${c.bRollSuggestion}`)
        .join('\n'),
      voiceover: result.voiceoverNotes,
      subtitlesSrt: result.subtitlesSrt,
      description: result.seoDescription,
      titleOptions: [result.seoTitle],
      tags: result.tags,
      hashtags: [],
      musicSuggestions: [],
      imagePrompts: [],
      videoPrompts: result.bRollShotList,
      thumbnailConcepts: [],
      checklist: [],
    });
    setSaved(true);
  };

  const downloadSrt = () => {
    if (!result) return;
    const blob = new Blob([result.subtitlesSrt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'long-video-subtitles.srt';
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Long Video Studio (16:9 Production)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Structure 16:9 long-form videos with intro/outro scripts, copy-ready YouTube chapters
            and timestamps, B-roll shot lists, SRT captions, and long-form SEO.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Long-Form Topic
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Target Duration</span>
                <span className="font-mono tabular-nums text-indigo-600 dark:text-cyan-400">
                  {durationMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={45}
                step={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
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
                Format Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option>Documentary & Deep Dive</option>
                <option>Step-by-Step Masterclass</option>
                <option>Case Study & Breakdown</option>
                <option>Product Comparison & Review</option>
              </select>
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
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
            <span>{loading ? 'Building 16:9 Production Plan...' : 'Generate Long Video Plan'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6" dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {result.seoTitle}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saved ? 'Saved' : 'Save Project'}</span>
              </button>
              <button
                type="button"
                onClick={downloadSrt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export .SRT</span>
              </button>
            </div>
          </div>

          {/* Chapters & Timestamps */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Chapters, Timestamps & B-Roll Plan
              </h4>
              <button
                type="button"
                onClick={copyChapters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
              >
                {copiedChapters ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedChapters ? 'Copied Timestamps' : 'Copy YouTube Chapters'}</span>
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.chapters.map((ch, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
                      {ch.timestamp}
                    </span>
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {ch.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{ch.keyPoints}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    B-Roll: {ch.bRollSuggestion}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Opening Intro (First 45 Seconds)
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {result.introScript}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Outro & Next-Video Bridge
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {result.outroScript}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
            <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Full Long-Form Script
            </h4>
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
              {result.fullScript}
            </pre>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                B-Roll Shot List & Voiceover Notes
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {result.bRollShotList.map((shot, i) => (
                  <li key={i}>{shot}</li>
                ))}
              </ul>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                Voiceover Direction: {result.voiceoverNotes}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Long-Form SEO Description & Tags
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {result.seoDescription}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                Tags: {result.tags.join(', ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
