import React, { useState } from 'react';
import { Download, Globe2, Loader2 } from 'lucide-react';
import { WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, TranslationResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const LanguageStudioPage: React.FC = () => {
  const { recordAiRequest, recordExport } = useWorkspace();

  const [targetLangCode, setTargetLangCode] = useState('hi');
  const [contentType, setContentType] = useState('Script & Subtitles');
  const [titleText, setTitleText] = useState('5 Editing Habits That Double Watch Time');
  const [descriptionText, setDescriptionText] = useState(
    'Learn five practical retention techniques you can apply to your next YouTube video.'
  );
  const [sourceText, setSourceText] = useState(
    '1\n00:00:00,000 --> 00:00:04,000\nMost creators lose half their audience before second ten.\n\n2\n00:00:04,000 --> 00:00:08,500\nHere are five practical edits that keep viewers watching to the end.'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslationResponse | null>(null);
  const [editedOutput, setEditedOutput] = useState('');

  const selectedLang =
    WORLD_LANGUAGES.find((l) => l.code === targetLangCode) || WORLD_LANGUAGES[0];

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { result: data } = await aiApi.translate({
        sourceText,
        titleText,
        descriptionText,
        targetLanguage: `${selectedLang.name} (${selectedLang.nativeName})`,
        targetRegion: selectedLang.defaultRegion,
        contentType,
      });
      setResult(data);
      setEditedOutput(data.translatedScript);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Localization failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadTranslated = () => {
    const ext = sourceText.includes('-->') ? 'srt' : 'txt';
    const blob = new Blob([editedOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localized-${selectedLang.code}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Global Language Studio
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Translate scripts, titles, descriptions, and SRT subtitles across 16+ world languages
            with full UTF-8 Unicode rendering and automatic right-to-left (RTL) layout for Arabic
            and Urdu. Always review translations before publishing.
          </p>
        </div>

        {/* Language Selector Grid */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Select Target Language ({selectedLang.name} · {selectedLang.rtl ? 'RTL Layout' : 'LTR Layout'})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {WORLD_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setTargetLangCode(lang.code)}
                className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                  targetLangCode === lang.code
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 hover:border-indigo-400'
                }`}
              >
                <div className="text-xs font-semibold truncate">{lang.name}</div>
                <div
                  className={`text-[11px] truncate ${
                    targetLangCode === lang.code ? 'text-indigo-100' : 'text-slate-500'
                  }`}
                >
                  {lang.nativeName}
                </div>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTranslate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Source Title
              </label>
              <input
                type="text"
                value={titleText}
                onChange={(e) => setTitleText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Asset Type
              </label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                <option>Script & Subtitles</option>
                <option>SRT Captions Only</option>
                <option>Full Video Script</option>
                <option>Title & Description SEO</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Source Description
            </label>
            <input
              type="text"
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Source Script or SRT Subtitles
            </label>
            <textarea
              rows={5}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm font-mono text-slate-900 dark:text-white"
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
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe2 className="w-4 h-4" />}
            <span>
              {loading ? `Localizing to ${selectedLang.name}...` : `Localize to ${selectedLang.name}`}
            </span>
          </button>
        </form>
      </div>

      {result && (
        <div
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5"
          dir={selectedLang.rtl ? 'rtl' : 'ltr'}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                Localized Output · {selectedLang.name} ({selectedLang.nativeName}) ·{' '}
                {selectedLang.rtl ? 'RTL Active' : 'LTR'}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {result.translatedTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={downloadTranslated}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export UTF-8 File</span>
            </button>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200">
            {result.translatedDescription}
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Editable Translation Review (Verify cultural idioms & pronunciation before publishing)
            </label>
            <textarea
              rows={7}
              value={editedOutput}
              onChange={(e) => setEditedOutput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Regional Cultural Adaptations
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc px-5">
                {result.regionalAdaptations.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Regional Content Suggestions ({selectedLang.defaultRegion})
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc px-5">
                {result.regionalTopicIdeas.map((idea, i) => (
                  <li key={i}>{idea}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-amber-700 dark:text-amber-300 pt-2 border-t border-slate-200 dark:border-slate-800">
            Human Review Notice: {result.reviewNotes}
          </p>
        </div>
      )}
    </div>
  );
};
