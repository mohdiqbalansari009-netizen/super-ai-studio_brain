import React, { useEffect, useState } from 'react';
import { HardDrive, LogIn, LogOut, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import { PLAN_TIERS, TARGET_COUNTRIES, WORLD_LANGUAGES } from '../lib/constants';
import { estimateLocalStorageUsageMb } from '../lib/indexedDb';
import { useWorkspace } from '../hooks/useWorkspace';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsAccountPageProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export const SettingsAccountPage: React.FC<SettingsAccountPageProps> = ({ theme, toggleTheme }) => {
  const {
    user,
    authError,
    profile,
    planLimits,
    integrations,
    projects,
    thumbnails,
    signInWithGoogle,
    signOut,
    saveProfileChanges,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [channelName, setChannelName] = useState(profile.channelName);
  const [channelHandle, setChannelHandle] = useState(profile.channelHandle);
  const [niche, setNiche] = useState(profile.niche);
  const [preferredLanguage, setPreferredLanguage] = useState(profile.preferredLanguage);
  const [targetCountry, setTargetCountry] = useState(profile.targetCountry);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ usedMb: number; quotaMb: number } | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setChannelName(profile.channelName);
    setChannelHandle(profile.channelHandle);
    setNiche(profile.niche);
    setPreferredLanguage(profile.preferredLanguage);
    setTargetCountry(profile.targetCountry);
  }, [profile]);

  useEffect(() => {
    estimateLocalStorageUsageMb()
      .then(setStorageInfo)
      .catch(() => setStorageInfo(null));
  }, [projects.length, thumbnails.length]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await saveProfileChanges({
        displayName,
        channelName,
        channelHandle,
        niche,
        preferredLanguage,
        targetCountry,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account & Cloud Sync */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Account, Cloud Sync & Preferences
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {user
                ? `Signed in as ${user.email || user.displayName} — optionally synced to Firebase Spark Free Tier (no paid database or Supabase required).`
                : 'Running 100% locally using browser IndexedDB with full offline PWA support. Optional Firebase Spark Free Tier Google sign-in is available for cross-device sync.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google</span>
              </button>
            )}
          </div>
        </div>

        {authError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            {authError}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Creator Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                YouTube Channel Name
              </label>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="Your channel name"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Channel Handle
              </label>
              <input
                type="text"
                value={channelHandle}
                onChange={(e) => setChannelHandle(e.target.value)}
                placeholder="@yourhandle"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Primary Niche
              </label>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Default Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name} ({l.nativeName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Default Target Country
              </label>
              <select
                value={targetCountry}
                onChange={(e) => setTargetCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {TARGET_COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Profile Settings'}</span>
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Preferences updated.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
              </button>
              <PWAInstallButton compact />
            </div>
          </div>
        </form>

        <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          Security & Password Recovery: Account authentication is secured by Google OAuth via
          Firebase Auth. Password recovery and 2-step verification are managed directly through your
          Google Account security settings.
        </p>
      </div>

      {/* Zero-Cost Free-First Architecture & Local Storage */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <span>Zero-Cost Free-First Plan ($0 Forever · Billing Disabled)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Every core tool works without paid API keys, credit cards, or automatic billing.
              Projects save directly in browser IndexedDB, video editing runs via FFmpeg.wasm, and
              AI endpoints use strictly free-tier Gemini models with rate-limit protection.
            </p>
          </div>
          {storageInfo && (
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
              <HardDrive className="w-3.5 h-3.5 text-indigo-500 dark:text-cyan-400" />
              <span>
                IndexedDB: {storageInfo.usedMb} MB used
                {storageInfo.quotaMb > 0 ? ` / ${storageInfo.quotaMb} MB browser quota` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Free AI Runs</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {profile.aiRequestsUsed} / {planLimits.aiRequestsPerMonth}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Saved Projects</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {projects.length} / {planLimits.maxProjects}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Thumbnails</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {thumbnails.length} / {planLimits.maxThumbnails}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70">
            <div className="text-slate-500">Local Exports</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {profile.exportsCount} / {planLimits.exportsPerMonth}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 pr-4">Active Tier</th>
                <th className="py-2.5 pr-4">Cost & Billing</th>
                <th className="py-2.5 pr-4 text-right">Soft AI Tracker/mo</th>
                <th className="py-2.5 pr-4 text-right">Local Projects</th>
                <th className="py-2.5 pr-4 text-right">Thumbnails</th>
                <th className="py-2.5 text-right">Local Storage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {PLAN_TIERS.map((tier) => (
                <tr key={tier.id}>
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{tier.name}</div>
                    <div className="text-[11px] text-slate-500">{tier.audience}</div>
                  </td>
                  <td className="py-3 pr-4 font-semibold text-emerald-600 dark:text-emerald-400">
                    {tier.priceLabel}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono">{tier.aiRequestsPerMonth}</td>
                  <td className="py-3 pr-4 text-right font-mono">{tier.maxProjects}</td>
                  <td className="py-3 pr-4 text-right font-mono">{tier.maxThumbnails}</td>
                  <td className="py-3 text-right font-mono">{tier.storageLimitMb} MB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zero-Cost Stack Readiness Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Zero-Cost Stack & Runtime Status
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            No paid API keys, YouTube OAuth secrets, or Supabase databases are required. Free-tier
            Gemini keys stay strictly server-side.
          </p>
        </div>

        {integrations ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(
              [
                ['Gemini Free-Tier AI', integrations.geminiFreeTier],
                ['IndexedDB Local Project Storage', integrations.indexedDbLocalStorage],
                ['FFmpeg.wasm Browser Video Engine', integrations.ffmpegWasmBrowser],
                ['Canvas 2D HD Thumbnail Engine', integrations.thumbnailCanvasEngine],
                ['Firebase Spark Free Sync (Optional)', integrations.firebaseSparkOptional],
              ] as const
            ).map(([label, item]) => (
              <div
                key={label}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.detail}</div>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    item.active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.active ? 'Active · $0' : 'Set Free GEMINI_API_KEY'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Checking zero-cost runtime status...
          </p>
        )}
      </div>
    </div>
  );
};
