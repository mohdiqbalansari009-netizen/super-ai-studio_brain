import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckSquare,
  Clapperboard,
  Copy,
  Download,
  Loader2,
  Save,
  Square,
} from 'lucide-react';
import { isRtlLanguage, TARGET_COUNTRIES, WORLD_LANGUAGES } from '../lib/constants';
import { VideoFactoryPackage } from '../lib/types';
import { aiApi } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

type FactoryTab = 'script' | 'storyboard' | 'prompts' | 'audio' | 'seo' | 'checklist';

export const VideoFactoryPage: React.FC = () => {
  const {
    profile,
    draftTopicSeed,
    draftFormatSeed,
    addProject,
    recordAiRequest,
    recordExport,
  } = useWorkspace();

  const [topic, setTopic] = useState(
    draftTopicSeed || '7 Smartphone Camera Tricks That Make YouTube Videos Look Like Cinema'
  );
  const [format, setFormat] = useState<'shorts' | 'long'>(draftFormatSeed || 'long');
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [country, setCountry] = useState(profile.targetCountry || 'Global');
  const [duration, setDuration] = useState(format === 'shorts' ? '60 seconds' : '10 minutes');
  const [style, setStyle] = useState('Educational & High-Retention');
  const [audience, setAudience] = useState('Beginner & intermediate YouTube creators');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pkg, setPkg] = useState<VideoFactoryPackage | null>(null);
  const [activeTab, setActiveTab] = useState<FactoryTab>('script');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (draftTopicSeed) setTopic(draftTopicSeed);
    if (draftFormatSeed) {
      setFormat(draftFormatSeed);
      setDuration(draftFormatSeed === 'shorts' ? '60 seconds' : '10 minutes');
    }
  }, [draftTopicSeed, draftFormatSeed]);

  const rtl = isRtlLanguage(language);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const { result } = await aiApi.videoFactory({
        topic,
        format,
        language,
        country,
        duration,
        style,
        audience,
      });
      setPkg(result);
      setCheckedItems({});
      setActiveTab('script');
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate video package.');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  const handleSaveProject = async () => {
    if (!pkg) return;
    await addProject({
      title: pkg.titleOptions[0] || topic.slice(0, 120),
      topic,
      format,
      language,
      country,
      duration,
      style,
      audience,
      status: 'ready',
      concept: pkg.originalConcept,
      hook: pkg.openingHook,
      script: pkg.completeScript,
      storyboardSummary: pkg.storyboard
        .map((s) => `Scene ${s.sceneNumber} (${s.timecode}): ${s.visualAction} | ${s.audioCue}`)
        .join('\n'),
      voiceover: pkg.voiceoverScript,
      subtitlesSrt: pkg.subtitlesSrt,
      description: pkg.description,
      titleOptions: pkg.titleOptions,
      tags: pkg.tags,
      hashtags: pkg.hashtags,
      musicSuggestions: pkg.backgroundMusicSuggestions,
      imagePrompts: pkg.imagePrompts,
      videoPrompts: pkg.videoPrompts,
      thumbnailConcepts: pkg.thumbnailConcepts.map(
        (t) => `${t.style}: "${t.headlineText}" — ${t.visualLayout}`
      ),
      checklist: pkg.productionChecklist,
    });
    setSavedNotice('Project saved to your Production Library.');
  };

  const handleExportMarkdown = () => {
    if (!pkg) return;
    const md = [
      `# ${pkg.titleOptions[0] || topic}`,
      `Format: ${format.toUpperCase()} | Language: ${language} | Country: ${country} | Duration: ${duration}`,
      `\n## 1. Original Concept\n${pkg.originalConcept}`,
      `\n## 2. Opening Hook\n${pkg.openingHook}`,
      `\n## 3. Complete Script\n${pkg.completeScript}`,
      `\n## 4. Scene-by-Scene Storyboard\n${pkg.storyboard
        .map(
          (s) =>
            `- **Scene ${s.sceneNumber} (${s.timecode})**: ${s.visualAction} | Camera: ${s.cameraAndFraming} | Audio: ${s.audioCue}`
        )
        .join('\n')}`,
      `\n## 5. Image Generation Prompts\n${pkg.imagePrompts.map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
      `\n## 6. Video Generation Prompts\n${pkg.videoPrompts.map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
      `\n## 7. Voiceover Script\n${pkg.voiceoverScript}`,
      `\n## 8. Subtitles (SRT)\n\`\`\`srt\n${pkg.subtitlesSrt}\n\`\`\``,
      `\n## 9. Background Music Suggestions\n${pkg.backgroundMusicSuggestions.map((m) => `- ${m}`).join('\n')}`,
      `\n## 10. Title Options\n${pkg.titleOptions.map((t) => `- ${t}`).join('\n')}`,
      `\n## 11. Description\n${pkg.description}`,
      `\n## 12. Hashtags\n${pkg.hashtags.join(' ')}`,
      `\n## 13. Tags\n${pkg.tags.join(', ')}`,
      `\n## 14. Thumbnail Concepts\n${pkg.thumbnailConcepts
        .map((t) => `- **${t.style}**: "${t.headlineText}" — ${t.visualLayout} (${t.colorDirection})`)
        .join('\n')}`,
      `\n## 15. Production Checklist\n${pkg.productionChecklist.map((c) => `- [ ] ${c}`).join('\n')}`,
    ].join('\n');
    downloadFile('super-ai-youtube-project-package.md', md, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              One Click Video Factory
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Generate a complete, exportable 15-part YouTube production package in seconds. Outputs
              blueprints, scripts, prompts, and SRT files without fabricating rendered MP4 files.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 shrink-0 self-start">
            <button
              type="button"
              onClick={() => {
                setFormat('shorts');
                setDuration('60 seconds');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                format === 'shorts'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Shorts (9:16)
            </button>
            <button
              type="button"
              onClick={() => {
                setFormat('long');
                setDuration('10 minutes');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                format === 'long'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Long Video (16:9)
            </button>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Video Topic
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter your exact video idea or topic..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Language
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
                Target Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {TARGET_COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Duration
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Content Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option>Educational & High-Retention</option>
                <option>Cinematic Storytelling</option>
                <option>Fast-Paced Tech Review</option>
                <option>Documentary Deep Dive</option>
                <option>Tutorial Step-by-Step</option>
                <option>News & Commentary</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Audience Type
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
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
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Clapperboard className="w-4 h-4" />
            )}
            <span>
              {loading ? 'Building 15-Part Production Package...' : 'Generate Complete Video Package'}
            </span>
          </button>
        </form>
      </div>

      {pkg && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] overflow-hidden">
          {/* Action Toolbar */}
          <div className="p-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
              {(
                [
                  ['script', 'Script & Hook'],
                  ['storyboard', 'Storyboard'],
                  ['prompts', 'Image & Video Prompts'],
                  ['audio', 'Voiceover & SRT'],
                  ['seo', 'SEO & Thumbnails'],
                  ['checklist', 'Checklist'],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === tabId
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveProject}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Project</span>
              </button>
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export MD</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    'video-factory-package.json',
                    JSON.stringify({ topic, format, language, country, duration, ...pkg }, null, 2),
                    'application/json;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="px-6 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {savedNotice}
            </div>
          )}

          <div className="p-6 space-y-6" dir={rtl ? 'rtl' : 'ltr'}>
            {activeTab === 'script' && (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    01. Original Video Concept
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                    {pkg.originalConcept}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      02. Powerful Opening Hook (First 3–5 Seconds)
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('hook', pkg.openingHook)}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-500"
                    >
                      {copiedKey === 'hook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'hook' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                    {pkg.openingHook}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      03. Complete Production Script
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('script', pkg.completeScript)}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-500"
                    >
                      {copiedKey === 'script' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'script' ? 'Copied' : 'Copy Script'}</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
                    {pkg.completeScript}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === 'storyboard' && (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  04. Scene-by-Scene Storyboard
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                        <th className="py-2.5 pr-4">Scene</th>
                        <th className="py-2.5 pr-4">Timecode</th>
                        <th className="py-2.5 pr-4">Visual Action</th>
                        <th className="py-2.5 pr-4">Camera & Framing</th>
                        <th className="py-2.5">Audio / SFX</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {pkg.storyboard.map((scene) => (
                        <tr key={scene.sceneNumber}>
                          <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                            #{scene.sceneNumber}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-indigo-600 dark:text-cyan-400 whitespace-nowrap tabular-nums">
                            {scene.timecode}
                          </td>
                          <td className="py-3 pr-4 text-slate-800 dark:text-slate-100">
                            {scene.visualAction}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                            {scene.cameraAndFraming}
                          </td>
                          <td className="py-3 text-slate-600 dark:text-slate-300">
                            {scene.audioCue}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'prompts' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    05. Image Generation Prompts
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {pkg.imagePrompts.map((prompt, idx) => (
                      <div key={idx} className="py-3 flex items-start justify-between gap-3">
                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          {idx + 1}. {prompt}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyText(`img-${idx}`, prompt)}
                          className="p-1.5 text-slate-400 hover:text-indigo-500 shrink-0"
                        >
                          {copiedKey === `img-${idx}` ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    06. Video / B-Roll Generation Prompts
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {pkg.videoPrompts.map((prompt, idx) => (
                      <div key={idx} className="py-3 flex items-start justify-between gap-3">
                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          {idx + 1}. {prompt}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyText(`vid-${idx}`, prompt)}
                          className="p-1.5 text-slate-400 hover:text-indigo-500 shrink-0"
                        >
                          {copiedKey === `vid-${idx}` ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'audio' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      07. Clean Voiceover Narration
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('vo', pkg.voiceoverScript)}
                      className="text-xs text-slate-500 hover:text-indigo-500"
                    >
                      {copiedKey === 'vo' ? 'Copied' : 'Copy Voiceover'}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
                    {pkg.voiceoverScript}
                  </pre>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      08. Timed Subtitles (SRT)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadFile('subtitles.srt', pkg.subtitlesSrt, 'text/plain;charset=utf-8')
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .SRT</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                    {pkg.subtitlesSrt}
                  </pre>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    09. Background Music Direction
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                    {pkg.backgroundMusicSuggestions.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'seo' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    10. Title Options
                  </div>
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {pkg.titleOptions.map((t, i) => (
                      <li key={i} className="py-2.5 flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">
                          {t}
                        </span>
                        <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                          {t.length} chars
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      11. SEO Description
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('desc', pkg.description)}
                      className="text-xs text-slate-500 hover:text-indigo-500"
                    >
                      {copiedKey === 'desc' ? 'Copied' : 'Copy Description'}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
                    {pkg.description}
                  </pre>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      12. Hashtags
                    </div>
                    <p className="text-sm text-indigo-600 dark:text-cyan-300 leading-relaxed">
                      {pkg.hashtags.join(' ')}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                      13. Tags
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {pkg.tags.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                    14. Thumbnail Concepts
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {pkg.thumbnailConcepts.map((tc, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="text-xs text-indigo-600 dark:text-cyan-400 font-medium">
                          {tc.style}
                        </div>
                        <div className="font-display font-bold text-base text-slate-900 dark:text-white">
                          "{tc.headlineText}"
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {tc.visualLayout}
                        </p>
                        <p className="text-[11px] text-slate-500">{tc.colorDirection}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'checklist' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  15. Final Production & Upload Checklist
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {pkg.productionChecklist.map((item, idx) => {
                    const done = Boolean(checkedItems[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full py-3 flex items-start gap-3 text-left"
                      >
                        {done ? (
                          <CheckSquare className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <span
                          className={`text-sm ${
                            done
                              ? 'line-through text-slate-400'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
