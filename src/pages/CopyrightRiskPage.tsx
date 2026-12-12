import React, { useState } from 'react';
import { ExternalLink, Loader2, ShieldAlert } from 'lucide-react';
import { aiApi, CopyrightResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const CopyrightRiskPage: React.FC = () => {
  const { recordAiRequest } = useWorkspace();

  const [musicSource, setMusicSource] = useState(
    'YouTube Audio Library ambient track (CC-BY attribution required)'
  );
  const [footageSource, setFootageSource] = useState(
    'Original screen recordings plus two 6-second clips from an official product keynote for commentary'
  );
  const [imageSource, setImageSource] = useState(
    'Custom designed graphics and screenshots of public software interfaces'
  );
  const [videoContext, setVideoContext] = useState(
    'Educational critique and tutorial with original spoken narration throughout'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CopyrightResponse | null>(null);

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { result: data } = await aiApi.copyrightCheck({
        musicSource,
        footageSource,
        imageSource,
        videoContext,
      });
      setResult(data);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Copyright risk review failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Copyright Risk Assistant
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Structured pre-upload review covering music licensing, third-party footage, image
            rights, reused-content risks, and attribution steps. This assistant provides risk
            guidance and never certifies copyright-free status or legal clearance.
          </p>
        </div>

        <form onSubmit={handleReview} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Music & Audio Sources
              </label>
              <textarea
                rows={2}
                value={musicSource}
                onChange={(e) => setMusicSource(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Third-Party Video Clips / Footage
              </label>
              <textarea
                rows={2}
                value={footageSource}
                onChange={(e) => setFootageSource(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Images, Logos & Graphics
              </label>
              <textarea
                rows={2}
                value={imageSource}
                onChange={(e) => setImageSource(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Transformative Purpose & Commentary Context
              </label>
              <textarea
                rows={2}
                value={videoContext}
                onChange={(e) => setVideoContext(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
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
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            <span>{loading ? 'Reviewing Asset Risks...' : 'Run Copyright Risk Review'}</span>
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Overall Advisory Signal: {result.overallAdvisoryLevel}
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.assetReviews.map((item, i) => (
                <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.assetCategory}
                    </span>
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {item.riskIndicator}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{item.consideration}</p>
                  <p className="text-xs text-indigo-600 dark:text-cyan-400">
                    Action: {item.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Attribution & License Verification Steps
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {result.attributionGuidance.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                {result.verificationChecklist.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Official Policy Reference Sources
              </h3>
              <ul className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'YouTube Copyright & Fair Use Help Center',
                    url: 'https://support.google.com/youtube/answer/2797466',
                  },
                  {
                    label: 'YouTube Channel Monetization & Reused Content Policies',
                    url: 'https://support.google.com/youtube/answer/1311392',
                  },
                  {
                    label: 'Creative Commons License Attribution Guide',
                    url: 'https://creativecommons.org/share-your-work/cclicenses/',
                  },
                ].map((ref) => (
                  <li key={ref.url} className="flex items-center justify-between gap-2">
                    <span className="text-slate-700 dark:text-slate-200">{ref.label}</span>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-cyan-400 hover:underline shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-amber-700 dark:text-amber-300 pt-3 border-t border-slate-200 dark:border-slate-800">
                {result.legalDisclaimer}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
