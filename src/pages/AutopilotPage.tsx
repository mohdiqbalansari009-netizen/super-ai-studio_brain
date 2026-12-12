import React, { useState } from 'react';
import { Bot, CheckSquare, Loader2, Plus, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { aiApi, AutopilotResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const AutopilotPage: React.FC = () => {
  const {
    profile,
    projects,
    calendarItems,
    autopilotTasks,
    addAutopilotTask,
    toggleTask,
    removeTask,
    recordAiRequest,
  } = useWorkspace();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AutopilotResponse | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualPriority, setManualPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const handleGeneratePlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const { result } = await aiApi.autopilot({
        niche: profile.niche || 'YouTube Creator',
        unfinishedProjects: projects
          .filter((p) => p.status !== 'published')
          .map((p) => `${p.title} (${p.status})`),
        scheduledItems: calendarItems.map((c) => `${c.scheduledDate}: ${c.title} (${c.status})`),
        audienceRegion: profile.targetCountry || 'Global',
      });
      setAiPlan(result);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autopilot planning failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecommendedTasks = async () => {
    if (!aiPlan) return;
    const today = new Date().toISOString().slice(0, 10);
    for (const t of aiPlan.dailyTasks.slice(0, 5)) {
      const cat =
        t.category === 'weekly' || t.category === 'opportunity' || t.category === 'publishing_draft'
          ? t.category
          : 'daily';
      const pri = t.priority.toLowerCase().includes('high')
        ? 'high'
        : t.priority.toLowerCase().includes('low')
        ? 'low'
        : 'medium';
      await addAutopilotTask({
        title: t.title,
        category: cat,
        priority: pri,
        completed: false,
        dueDate: today,
        reason: t.reason,
      });
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    await addAutopilotTask({
      title: manualTitle.trim(),
      category: 'daily',
      priority: manualPriority,
      completed: false,
      dueDate: new Date().toISOString().slice(0, 10),
      reason: 'Added manually by creator',
    });
    setManualTitle('');
  };

  const draftsAwaitingApproval = calendarItems.filter((c) => c.status === 'scheduled');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Creator Autopilot
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              AI workflow manager that turns your unfinished scripts and content calendar into daily
              tasks and publishing drafts. Publishing always requires explicit user approval.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGeneratePlan}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
            <span>{loading ? 'Building Daily Plan...' : 'Generate Autopilot Plan'}</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3 tabular-nums">
          <span>Active Unfinished Projects: {projects.filter((p) => p.status !== 'published').length}</span>
          <span aria-hidden="true">·</span>
          <span>Scheduled Drafts: {calendarItems.length}</span>
          <span aria-hidden="true">·</span>
          <span>Auto-Publish Disabled (Manual Confirmation Enforced)</span>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {aiPlan && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                AI Weekly Focus & Scheduling Window
              </div>
              <p className="text-sm font-medium text-slate-900 dark:text-white mt-1">
                {aiPlan.weeklyFocus}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Scheduling Guidance: {aiPlan.schedulingWindowNote}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddRecommendedTasks}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save All Tasks to Queue</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Recommended Daily Actions
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {aiPlan.dailyTasks.map((t, i) => (
                  <div key={i} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {t.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Priority: {t.priority} · {t.reason}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Detected Content Opportunities
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {aiPlan.contentOpportunities.map((opp, i) => (
                  <li key={i}>{opp}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Task Queue + Approval Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Creator Action Queue ({autopilotTasks.filter((t) => !t.completed).length} open)
          </h3>

          <form onSubmit={handleAddManual} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Add a custom daily task..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <select
              value={manualPriority}
              onChange={(e) => setManualPriority(e.target.value as 'high' | 'medium' | 'low')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Add Task
            </button>
          </form>

          {autopilotTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No tasks queued yet. Generate an Autopilot plan or add your first task above.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {autopilotTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id, !task.completed)}
                    className="flex items-start gap-3 text-left min-w-0"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Priority: {task.priority} · {task.reason}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    aria-label="Delete task"
                    className="p-1.5 text-slate-400 hover:text-rose-500 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-cyan-400">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Publishing Approval Gate
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            SUPER AI YOUTUBE never auto-publishes to YouTube. Every scheduled video draft waits for
            your explicit confirmation in the Content Calendar.
          </p>
          {draftsAwaitingApproval.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
              No scheduled drafts currently awaiting publish approval.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {draftsAwaitingApproval.map((d) => (
                <div key={d.id} className="py-3 space-y-0.5">
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {d.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {d.scheduledDate} at {d.scheduledTime} · {d.format}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
