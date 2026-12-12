import React, { useState } from 'react';
import { Download, FileBarChart2, Loader2, Save } from 'lucide-react';
import { aiApi, GrowthReportAiResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const GrowthReportPage: React.FC = () => {
  const {
    profile,
    projects,
    thumbnails,
    calendarItems,
    autopilotTasks,
    growthReports,
    importedAnalytics,
    addGrowthReport,
    recordAiRequest,
    recordExport,
  } = useWorkspace();

  const [optionalRealNotes, setOptionalRealNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GrowthReportAiResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const shortsCount = projects.filter((p) => p.format === 'shorts').length;
  const longCount = projects.filter((p) => p.format === 'long').length;
  const completedTasks = autopilotTasks.filter((t) => t.completed).length;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSavedNotice(false);

    const hasStudioCsv = Boolean(importedAnalytics && importedAnalytics.videos.length > 0);
    const measuredSummary = [
      `Saved Shorts Packages: ${shortsCount}`,
      `Saved Long-Form Packages: ${longCount}`,
      `Saved Thumbnails: ${thumbnails.length}`,
      `Scheduled Content Calendar Items: ${calendarItems.length}`,
      `Completed Autopilot Tasks: ${completedTasks} / ${autopilotTasks.length}`,
      hasStudioCsv && importedAnalytics
        ? `Imported YouTube Studio CSV (${importedAnalytics.videos.length} videos): ${importedAnalytics.totalViews.toLocaleString()} views, ${importedAnalytics.totalWatchHours} watch hours, ${importedAnalytics.totalSubscribersDelta} net subscribers.`
        : 'No YouTube Studio CSV imported yet.',
      optionalRealNotes.trim()
        ? `Creator-Provided Notes: ${optionalRealNotes.trim()}`
        : 'No additional manual notes provided.',
    ].join('\n');

    try {
      const { result } = await aiApi.growthReport({
        dataSource:
          hasStudioCsv || optionalRealNotes.trim() ? 'connected_youtube' : 'workspace_activity',
        measuredStats: measuredSummary,
        niche: profile.niche || 'Creator Growth',
      });
      setReport(result);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate Growth Report.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!report) return;
    await addGrowthReport({
      title: report.reportTitle,
      dataSource: optionalRealNotes.trim() ? 'connected_youtube' : 'workspace_activity',
      summary: report.measuredObservations.join(' '),
      recommendations: report.nextActions,
    });
    setSavedNotice(true);
  };

  const handleExport = () => {
    if (!report) return;
    const md = [
      `# ${report.reportTitle}`,
      `\n## Measured Results\n${report.measuredObservations.map((m) => `- ${m}`).join('\n')}`,
      `\n## AI-Generated Growth Suggestions\n${report.aiSuggestions
        .map((s) => `- **${s.area}**: ${s.recommendation} (Expected impact: ${s.expectedImpact})`)
        .join('\n')}`,
      `\n## Next Recommended Actions\n${report.nextActions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`,
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'super-ai-youtube-growth-report.md';
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Personalized Growth Report
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Strictly separates real measured workspace & creator-provided metrics from AI-generated
            strategic recommendations.
          </p>
        </div>

        {/* Measured Workspace Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Shorts Planned</div>
            <div className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {shortsCount}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Long-Form Planned</div>
            <div className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {longCount}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Calendar Pipeline</div>
            <div className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {calendarItems.length}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Tasks Completed</div>
            <div className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {completedTasks} / {autopilotTasks.length}
            </div>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Optional Verified YouTube Studio Metrics (Leave blank to audit workspace consistency only)
            </label>
            <textarea
              rows={2}
              value={optionalRealNotes}
              onChange={(e) => setOptionalRealNotes(e.target.value)}
              placeholder="e.g., Last 28 days: 12,400 views, 4.8% CTR on long-form, 62% average viewed on Shorts..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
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
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileBarChart2 className="w-4 h-4" />
            )}
            <span>{loading ? 'Compiling Growth Report...' : 'Generate Growth Report'}</span>
          </button>
        </form>
      </div>

      {report && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {report.reportTitle}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savedNotice ? 'Saved' : 'Save Report'}</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Markdown</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Section A — Measured Observations (Factual Inputs Only)
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {report.measuredObservations.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Section B — Next Recommended Actions (AI Generated)
              </div>
              <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-200 list-decimal pl-5">
                {report.nextActions.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              AI-Generated Channel Opportunity Breakdown
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {report.aiSuggestions.map((s, i) => (
                <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {s.area}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{s.recommendation}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Expected Impact: {s.expectedImpact}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {growthReports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Saved Growth Reports ({growthReports.length})
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {growthReports.map((r) => (
              <div key={r.id} className="py-3 space-y-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{r.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Basis: {r.dataSource} · {new Date(r.createdAt).toLocaleDateString()}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {r.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
