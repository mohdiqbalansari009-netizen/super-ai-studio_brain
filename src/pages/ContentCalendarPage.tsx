import React, { useState } from 'react';
import { CalendarDays, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { CalendarItem } from '../lib/types';
import { useWorkspace } from '../hooks/useWorkspace';

const STATUS_OPTIONS: Array<{ value: CalendarItem['status']; label: string }> = [
  { value: 'idea', label: 'Idea' },
  { value: 'scripting', label: 'Scripting' },
  { value: 'filming', label: 'Filming' },
  { value: 'editing', label: 'Editing' },
  { value: 'scheduled', label: 'Scheduled Draft' },
  { value: 'approved_to_publish', label: 'User Approved to Publish' },
];

export const ContentCalendarPage: React.FC = () => {
  const { calendarItems, addCalendarItem, setCalendarStatus, removeCalendarItem } = useWorkspace();

  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<'shorts' | 'long'>('shorts');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [scheduledTime, setScheduledTime] = useState('18:00');
  const [notes, setNotes] = useState('');
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addCalendarItem({
      title: title.trim(),
      format,
      scheduledDate,
      scheduledTime,
      status: 'idea',
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Content Calendar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Schedule Shorts and long-form uploads across production stages. Marking any item ready
            to publish requires explicit creator confirmation.
          </p>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Video Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 3 Hooks That Boost Shorts Watch Time"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'shorts' | 'long')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              <option value="shorts">Shorts (9:16)</option>
              <option value="long">Long-Form (16:9)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Date
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Time
            </label>
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums"
            />
          </div>

          <div className="lg:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule</span>
            </button>
          </div>

          <div className="lg:col-span-12">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional production notes (thumbnail status, language dubs, sponsor reminders)..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Scheduled Production Pipeline ({calendarItems.length})
            </h3>
          </div>
        </div>

        {calendarItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Your Content Calendar is clear
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Schedule your next Shorts or long-form release above to track every stage from Idea to
              User Approved.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {calendarItems.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.scheduledDate} at {item.scheduledTime} ·{' '}
                    {item.format === 'shorts' ? 'Shorts 9:16' : 'Long-Form 16:9'}
                    {item.notes ? ` · ${item.notes}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={item.status}
                    onChange={(e) => {
                      const next = e.target.value as CalendarItem['status'];
                      if (next === 'approved_to_publish') {
                        setConfirmApproveId(item.id);
                      } else {
                        setCalendarStatus(item.id, next);
                      }
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => removeCalendarItem(item.id)}
                    aria-label="Remove calendar item"
                    className="p-2 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Publishing Approval Modal */}
      {confirmApproveId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#11182C] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-indigo-600 dark:text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Confirm Publishing Authorization
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Mark this item as User Approved to Publish? SUPER AI YOUTUBE never publishes
              automatically without your explicit verification of script, subtitles, and copyright
              compliance.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmApproveId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await setCalendarStatus(confirmApproveId, 'approved_to_publish');
                  setConfirmApproveId(null);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
