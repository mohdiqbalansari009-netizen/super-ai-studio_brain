import React, { useState } from 'react';
import { Download, Loader2, Save, Video } from 'lucide-react';
import { isRtlLanguage, WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, ShortsStudioResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const ShortsStudioPage: React.FC = () => {
  const { profile, recordAiRequest, addProject, recordExport } = useWorkspace();

  const [topic, setTopic] = useState('Why 90% of YouTube Shorts Drop Off in the First 2 Seconds');
  const [durationSeconds, setDurationSeconds] = useState(45);
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [style, setStyle] = useState('High-Retention Hook & Visual Proof');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShortsStudioResponse | null>(null);
  const [saved, setSaved] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const { result: data } = await aiApi.shorts({
        topic,
        durationSeconds,
        language,
        style,
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Shorts Studio generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    await addProject({
      title: result.seoTitle || topic,
      topic,
      format: 'shorts',
      language,
      country: profile.targetCountry || 'Global',
      duration: `${durationSeconds}s`,
      style,
      audience: 'Vertical Shorts viewers',
      status: 'ready',
      concept: result.coverConcept.visualDirection,
      hook: result.hooks[0]?.spokenLine || '',
      script: result.scenes.map((s) => `[${s.timeRange}] ${s.spokenText}`).join('\n'),
      storyboardSummary: result.scenes
        .map((s) => `${s.timeRange}: ${s.visual9x16} (Interrupt: ${s.patternInterrupt})`)
        .join('\n'),
      voiceover: result.voiceoverText,
      subtitlesSrt: result.captionsSrt,
      description: result.seoDescription,
      titleOptions: [result.seoTitle],
      tags: result.hashtags.map((h) => h.replace(/^#/, '')),
      hashtags: result.hashtags,
      musicSuggestions: [],
      imagePrompts: [],
      videoPrompts: [],
      thumbnailConcepts: [result.coverConcept.headline],
      checklist: result.retentionBoosters,
    });
    setSaved(true);
  };

  const downloadSrt = () => {
    if (!result) return;
    const blob = new Blob([result.captionsSrt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shorts-captions.srt';
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Shorts Studio (9:16 Vertical Workflow)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Plan 15 to 180-second vertical Shorts with viral opening hooks, pattern interrupts,
            retention tips, timed SRT captions, and cover framing.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Shorts Concept or Topic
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
                <span>Target Length</span>
                <span className="font-mono tabular-nums text-indigo-600 dark:text-cyan-400">
                  {durationSeconds}s
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={180}
                step={5}
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>15s</span>
                <span>60s</span>
                <span>180s</span>
              </div>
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
                Pacing Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option>High-Retention Hook & Visual Proof</option>
                <option>Storytelling with Loop Ending</option>
                <option>Quick 3-Step Tutorial</option>
                <option>Myth Busting & Reaction</option>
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
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
            <span>{loading ? 'Designing 9:16 Blueprint...' : 'Generate Shorts Blueprint'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}
        >
          {/* Left: 9:16 Safe-Zone Cover Preview */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  9:16 Vertical Safe-Zone Frame
                </span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {durationSeconds}s
                </span>
              </div>
              <div className="aspect-[9/16] w-full max-w-[260px] mx-auto rounded-2xl bg-gradient-to-b from-[#111936] via-[#0B1124] to-[#090D1A] border border-indigo-500/30 p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="text-[11px] text-cyan-300 font-medium">
                  Top UI Safe Margin (15%)
                </div>
                <div className="space-y-2 text-center my-auto px-2">
                  <div className="font-display font-extrabold text-xl text-white leading-tight">
                    {result.coverConcept.headline}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {result.coverConcept.visualDirection}
                  </p>
                </div>
                <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-2">
                  Safe Zone Tip: {result.coverConcept.safeZoneTip}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saved ? 'Saved to Library' : 'Save Shorts Project'}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSrt}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Captions (.SRT)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Hooks, Scenes, SEO */}
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                0–3 Second Hook Variations
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.hooks.map((h, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                      {h.angle}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      “{h.spokenLine}”
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      On-screen caption: {h.onScreenText}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Scene Breakdown & Pattern Interrupts
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.scenes.map((s, i) => (
                  <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
                        {s.timeRange}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Interrupt: {s.patternInterrupt}
                      </span>
                    </div>
                    <p className="text-sm text-slate-900 dark:text-white">{s.spokenText}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Visual (9:16): {s.visual9x16}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Retention Boosters & Short-Form SEO
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {result.retentionBoosters.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Title: {result.seoTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {result.seoDescription}
                </p>
                <div className="text-xs text-indigo-600 dark:text-cyan-400">
                  {result.hashtags.join(' ')}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
