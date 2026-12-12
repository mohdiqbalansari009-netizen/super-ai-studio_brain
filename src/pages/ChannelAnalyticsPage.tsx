import React, { useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  FileSpreadsheet,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../hooks/useWorkspace';
import { ImportedChannelVideoRow } from '../lib/types';

const DEMO_GROWTH_SERIES = [
  { week: 'W1', shortsViews: 14200, longViews: 6800, subsGained: 185 },
  { week: 'W2', shortsViews: 19800, longViews: 8400, subsGained: 260 },
  { week: 'W3', shortsViews: 24500, longViews: 11200, subsGained: 340 },
  { week: 'W4', shortsViews: 31200, longViews: 14900, subsGained: 470 },
  { week: 'W5', shortsViews: 28900, longViews: 16400, subsGained: 510 },
  { week: 'W6', shortsViews: 39400, longViews: 21100, subsGained: 685 },
];

const DEMO_TRAFFIC_SOURCES = [
  { source: 'Shorts Feed', share: 42 },
  { source: 'YouTube Search', share: 26 },
  { source: 'Browse Features', share: 19 },
  { source: 'Suggested Videos', share: 9 },
  { source: 'External / PWA', share: 4 },
];

const DEMO_TOP_VIDEOS = [
  {
    title: '[DEMO] 5 Smartphone Lighting Tricks for Dark Studios',
    format: 'Long-Form',
    views: '24,810',
    avgDuration: '06:42',
    ctr: '7.4%',
    retention: '54%',
  },
  {
    title: '[DEMO] Fix Muddy Audio in 30 Seconds',
    format: 'Shorts',
    views: '68,420',
    avgDuration: '00:41',
    ctr: '—',
    retention: '88%',
  },
  {
    title: '[DEMO] Multilingual Dubbing Workflow Explained',
    format: 'Long-Form',
    views: '18,950',
    avgDuration: '08:15',
    ctr: '6.8%',
    retention: '51%',
  },
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumericCell(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[,%\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export const ChannelAnalyticsPage: React.FC = () => {
  const { importedAnalytics, updateImportedAnalytics } = useWorkspace();
  const [viewMode, setViewMode] = useState<'studio_csv' | 'demo'>(
    importedAnalytics ? 'studio_csv' : 'studio_csv'
  );
  const [csvError, setCsvError] = useState<string | null>(null);

  // Quick manual real video entry state
  const [manualTitle, setManualTitle] = useState('');
  const [manualViews, setManualViews] = useState('');
  const [manualHours, setManualHours] = useState('');
  const [manualSubs, setManualSubs] = useState('');
  const [manualCtr, setManualCtr] = useState('');

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setCsvError('CSV file must include a header row and at least one video row.');
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const titleIdx = headers.findIndex(
        (h) => h.includes('video title') || h === 'title' || h.includes('content')
      );
      const viewsIdx = headers.findIndex((h) => h.includes('views'));
      const watchIdx = headers.findIndex((h) => h.includes('watch time'));
      const subsIdx = headers.findIndex((h) => h.includes('subscriber'));
      const ctrIdx = headers.findIndex((h) => h.includes('click-through') || h.includes('ctr'));
      const avgDurIdx = headers.findIndex((h) => h.includes('average view duration'));

      if (viewsIdx === -1) {
        setCsvError(
          'Could not detect a "Views" column. Export "Table data.csv" from YouTube Studio → Analytics → Advanced Mode → Export.'
        );
        return;
      }

      const videos: ImportedChannelVideoRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const rawTitle = (titleIdx >= 0 ? cols[titleIdx] : cols[1] || cols[0]) || '';
        const lowerTitle = rawTitle.toLowerCase();
        // Skip YouTube Studio's summary "Total" row to avoid double-counting
        if (!rawTitle || lowerTitle === 'total' || cols[0]?.toLowerCase() === 'total') {
          continue;
        }
        const views = parseNumericCell(cols[viewsIdx]);
        const watchTimeHours = watchIdx >= 0 ? parseNumericCell(cols[watchIdx]) : 0;
        const subscribersDelta = subsIdx >= 0 ? parseNumericCell(cols[subsIdx]) : 0;
        const ctrPercent = ctrIdx >= 0 ? parseNumericCell(cols[ctrIdx]) : undefined;
        const avgViewDuration = avgDurIdx >= 0 ? cols[avgDurIdx] : undefined;

        videos.push({
          title: rawTitle.slice(0, 140),
          views,
          watchTimeHours: Number(watchTimeHours.toFixed(1)),
          subscribersDelta: Math.round(subscribersDelta),
          ctrPercent: ctrPercent && ctrPercent > 0 ? Number(ctrPercent.toFixed(1)) : undefined,
          avgViewDuration: avgViewDuration || undefined,
        });
      }

      if (videos.length === 0) {
        setCsvError('No individual video rows were found in the uploaded CSV.');
        return;
      }

      videos.sort((a, b) => b.views - a.views);
      const topVideos = videos.slice(0, 50);
      const totalViews = topVideos.reduce((acc, v) => acc + v.views, 0);
      const totalWatchHours = Number(
        topVideos.reduce((acc, v) => acc + v.watchTimeHours, 0).toFixed(1)
      );
      const totalSubscribersDelta = topVideos.reduce((acc, v) => acc + v.subscribersDelta, 0);

      await updateImportedAnalytics({
        sourceLabel: `YouTube Studio CSV (${file.name})`,
        importedAt: new Date().toISOString(),
        totalViews,
        totalWatchHours,
        totalSubscribersDelta,
        videos: topVideos,
      });
      setViewMode('studio_csv');
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Failed to parse CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddManualRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const row: ImportedChannelVideoRow = {
      title: manualTitle.trim().slice(0, 140),
      views: Math.max(0, Math.round(Number(manualViews) || 0)),
      watchTimeHours: Math.max(0, Number((Number(manualHours) || 0).toFixed(1))),
      subscribersDelta: Math.round(Number(manualSubs) || 0),
      ctrPercent: manualCtr ? Number((Number(manualCtr) || 0).toFixed(1)) : undefined,
    };

    const nextVideos = [row, ...(importedAnalytics?.videos || [])].slice(0, 50);
    const totalViews = nextVideos.reduce((acc, v) => acc + v.views, 0);
    const totalWatchHours = Number(
      nextVideos.reduce((acc, v) => acc + v.watchTimeHours, 0).toFixed(1)
    );
    const totalSubscribersDelta = nextVideos.reduce((acc, v) => acc + v.subscribersDelta, 0);

    await updateImportedAnalytics({
      sourceLabel: importedAnalytics?.sourceLabel || 'Manual YouTube Studio Log (IndexedDB)',
      importedAt: new Date().toISOString(),
      totalViews,
      totalWatchHours,
      totalSubscribersDelta,
      videos: nextVideos,
    });

    setManualTitle('');
    setManualViews('');
    setManualHours('');
    setManualSubs('');
    setManualCtr('');
  };

  const handleClearImported = async () => {
    await updateImportedAnalytics(null);
  };

  const avgImportedCtr =
    importedAnalytics && importedAnalytics.videos.some((v) => typeof v.ctrPercent === 'number')
      ? (
          importedAnalytics.videos
            .filter((v) => typeof v.ctrPercent === 'number')
            .reduce((acc, v) => acc + (v.ctrPercent || 0), 0) /
          importedAnalytics.videos.filter((v) => typeof v.ctrPercent === 'number').length
        ).toFixed(1) + '%'
      : '—';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Channel Analytics (Zero-Cost Studio CSV & Sandbox)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Analyze your real channel performance with zero paid APIs or OAuth setup. Export{' '}
              <code className="font-mono text-xs">Table data.csv</code> from YouTube Studio or log
              your real video stats locally in IndexedDB.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 shrink-0 self-start">
            <button
              type="button"
              onClick={() => setViewMode('studio_csv')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'studio_csv'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Your Studio Data (CSV)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('demo')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'demo'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Demo Sandbox
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span>
            Storage Mode:{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              100% Local IndexedDB · Zero Paid YouTube API Keys Needed
            </strong>
          </span>
          {viewMode === 'demo' ? (
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              DEMO MODE ACTIVE — Illustrative sample dataset only (not live channel data)
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              {importedAnalytics
                ? `Loaded: ${importedAnalytics.sourceLabel} (${importedAnalytics.videos.length} videos)`
                : 'No CSV imported yet — upload a YouTube Studio export or add rows below'}
            </span>
          )}
        </div>
      </div>

      {viewMode === 'studio_csv' ? (
        <div className="space-y-6">
          {/* CSV Importer + Manual Entry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Import YouTube Studio CSV
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                In YouTube Studio, open <strong>Analytics → Advanced Mode → Export → Comma-separated values (.csv)</strong> and upload{' '}
                <code className="font-mono">Table data.csv</code>. Parsed strictly in your browser.
              </p>

              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-cyan-400 bg-slate-50 dark:bg-slate-900/50 cursor-pointer transition-colors">
                <Upload className="w-6 h-6 text-indigo-600 dark:text-cyan-400" />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Select YouTube Studio .CSV File
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>

              {csvError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{csvError}</span>
                </div>
              )}

              {importedAnalytics && (
                <button
                  type="button"
                  onClick={handleClearImported}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Stored Studio Data</span>
                </button>
              )}
            </div>

            <form
              onSubmit={handleAddManualRow}
              className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4"
            >
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Or Log Real Video Stats Manually
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Saved straight to browser IndexedDB and fed automatically into your Growth Reports.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Video Title
                  </label>
                  <input
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="e.g., How I Grew My Shorts Channel from 0 to 10K"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Views
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={manualViews}
                    onChange={(e) => setManualViews(e.target.value)}
                    placeholder="12500"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Watch Time (hours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={manualHours}
                    onChange={(e) => setManualHours(e.target.value)}
                    placeholder="420.5"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Subscribers Gained
                  </label>
                  <input
                    type="number"
                    value={manualSubs}
                    onChange={(e) => setManualSubs(e.target.value)}
                    placeholder="140"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Impressions CTR % (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={manualCtr}
                    onChange={(e) => setManualCtr(e.target.value)}
                    placeholder="6.4"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Video Metrics to Local Analytics</span>
              </button>
            </form>
          </div>

          {importedAnalytics && importedAnalytics.videos.length > 0 ? (
            <div className="space-y-6">
              {/* Real Imported KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Measured Total Views
                  </div>
                  <div className="mt-1.5 text-xl font-display font-bold text-slate-900 dark:text-white">
                    {importedAnalytics.totalViews.toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                    From {importedAnalytics.videos.length} logged videos
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Watch Time (Hours)
                  </div>
                  <div className="mt-1.5 text-xl font-display font-bold text-slate-900 dark:text-white">
                    {importedAnalytics.totalWatchHours.toLocaleString()} hrs
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Imported Studio total</div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Subscribers Gained
                  </div>
                  <div className="mt-1.5 text-xl font-display font-bold text-slate-900 dark:text-white">
                    {importedAnalytics.totalSubscribersDelta >= 0 ? '+' : ''}
                    {importedAnalytics.totalSubscribersDelta.toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Net delta across rows</div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Average CTR
                  </div>
                  <div className="mt-1.5 text-xl font-display font-bold text-slate-900 dark:text-white">
                    {avgImportedCtr}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Across rows with CTR</div>
                </div>
              </div>

              {/* Real Imported Bar Chart */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Top Videos by Measured Views
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Source: {importedAnalytics.sourceLabel}
                    </p>
                  </div>
                  <BarChart3 className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={importedAnalytics.videos.slice(0, 10).map((v, idx) => ({
                        name: `V${idx + 1}`,
                        views: v.views,
                        title: v.title,
                      }))}
                      margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid #334155',
                          borderRadius: 12,
                          color: '#F8FAFC',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="views" name="Measured Views" fill="#06B6D4" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Real Imported Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Imported Video Performance Table ({importedAnalytics.videos.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                        <th className="py-2.5 pr-4">Video Title</th>
                        <th className="py-2.5 pr-4 text-right">Views</th>
                        <th className="py-2.5 pr-4 text-right">Watch Hours</th>
                        <th className="py-2.5 pr-4 text-right">Subs</th>
                        <th className="py-2.5 text-right">CTR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                      {importedAnalytics.videos.map((v, i) => (
                        <tr key={i}>
                          <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                            {v.title}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-xs">
                            {v.views.toLocaleString()}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-xs">
                            {v.watchTimeHours}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-xs">
                            {v.subscribersDelta >= 0 ? `+${v.subscribersDelta}` : v.subscribersDelta}
                          </td>
                          <td className="py-3 text-right font-mono text-xs">
                            {typeof v.ctrPercent === 'number' ? `${v.ctrPercent}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No YouTube Studio CSV imported yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Upload a free YouTube Studio CSV export above or add a video row manually to chart
                your real performance at $0 cost. You can also explore the sample dashboard.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('demo')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Preview Demo Analytics Sandbox</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Demo KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Subscribers (DEMO)', value: '18,420', note: '+2,450 last 42d' },
              { label: 'Total Views (DEMO)', value: '236,800', note: 'Shorts + Long-form' },
              { label: 'Watch Time (DEMO)', value: '9,410 hrs', note: 'Sample window' },
              { label: 'Avg View Duration (DEMO)', value: '05:18', note: 'Long-form avg' },
              { label: 'Impressions CTR (DEMO)', value: '6.9%', note: 'Retention avg 58%' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-4"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
                <div className="mt-1.5 text-xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                  {kpi.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.note}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Shorts vs Long-Form Views Trend (DEMO)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Illustrative 6-week channel comparison
                  </p>
                </div>
                <BarChart3 className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={DEMO_GROWTH_SERIES}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="shortsViews"
                      name="Shorts Views (DEMO)"
                      stroke="#06B6D4"
                      fill="#06B6D4"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="longViews"
                      name="Long-Form Views (DEMO)"
                      stroke="#6366F1"
                      fill="#6366F1"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Traffic Sources Share % (DEMO)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sample audience discovery breakdown
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={DEMO_TRAFFIC_SOURCES}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis type="number" domain={[0, 50]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis
                      type="category"
                      dataKey="source"
                      width={110}
                      tick={{ fontSize: 11, fill: '#94A3B8' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: 12,
                        color: '#F8FAFC',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="share" name="Share %" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Top Videos Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top Performing Videos (DEMO DATASET)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="py-2.5 pr-4">Video</th>
                    <th className="py-2.5 pr-4">Format</th>
                    <th className="py-2.5 pr-4 text-right">Views</th>
                    <th className="py-2.5 pr-4 text-right">Avg Duration</th>
                    <th className="py-2.5 pr-4 text-right">CTR</th>
                    <th className="py-2.5 text-right">Retention</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
                  {DEMO_TOP_VIDEOS.map((v, i) => (
                    <tr key={i}>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                        {v.title}
                      </td>
                      <td className="py-3 pr-4 text-xs text-indigo-600 dark:text-cyan-400">
                        {v.format}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs">{v.views}</td>
                      <td className="py-3 pr-4 text-right font-mono text-xs">{v.avgDuration}</td>
                      <td className="py-3 pr-4 text-right font-mono text-xs">{v.ctr}</td>
                      <td className="py-3 text-right font-mono text-xs">{v.retention}</td>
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
