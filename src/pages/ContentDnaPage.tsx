import React, { useState } from 'react';
import { Dna, Loader2 } from 'lucide-react';
import { aiApi, ContentDnaResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const ContentDnaPage: React.FC = () => {
  const { projects, recordAiRequest } = useWorkspace();

  const [newIdea, setNewIdea] = useState(
    'Top 5 AI Video Tools for Creators in 2026: Complete Workflow Comparison and Live Demo'
  );
  const [extraPrevious, setExtraPrevious] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ContentDnaResponse | null>(null);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const manualLines = extraPrevious
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const savedTitles = projects.map((p) => `${p.title} (${p.topic})`);

    try {
      const { result: data } = await aiApi.contentDna({
        newIdea,
        previousIdeas: [...savedTitles, ...manualLines].slice(0, 20),
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Content DNA scan failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Content DNA Scanner
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Compare your next video concept against your {projects.length} saved workspace projects
            to spot repetitive patterns, strengthen originality, and surface reused-content policy
            considerations. Advisory tool only — not a legal copyright clearance system.
          </p>
        </div>

        <form onSubmit={handleScan} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              New Video Concept, Hook, or Script Draft
            </label>
            <textarea
              rows={4}
              required
              value={newIdea}
              onChange={(e) => setNewIdea(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Additional Past Video Titles to Compare (One per line, optional)
            </label>
            <textarea
              rows={3}
              value={extraPrevious}
              onChange={(e) => setExtraPrevious(e.target.value)}
              placeholder="Paste earlier video titles from your channel..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-3 text-sm text-slate-900 dark:text-white"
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
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Dna className="w-4 h-4" />}
            <span>{loading ? 'Scanning Content DNA...' : 'Scan Originality & Overlap'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
            <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              Overlap Indicator: {result.overlapLevel}
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
              {result.similarityAssessment}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300 pt-2 border-t border-slate-200 dark:border-slate-800">
              Advisory Notice: {result.advisoryDisclaimer}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Repeated Patterns Detected
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {result.repeatedPatterns.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Originality Upgrades
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {result.originalityUpgrades.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Reused-Content Policy Signals
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {result.reusedContentWarnings.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
