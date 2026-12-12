import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { PLAN_TIERS } from '../lib/constants';
import {
  AutopilotTask,
  CalendarItem,
  GrowthReportRecord,
  ImportedChannelAnalytics,
  IntegrationStatusMap,
  ModuleId,
  PlanLimits,
  SavedThumbnail,
  UserProfile,
  VideoProject,
} from '../lib/types';
import {
  fetchIntegrationStatus,
  FreeTierLimitEvent,
  subscribeFreeTierLimit,
} from '../services/api';
import {
  createDefaultLocalProfile,
  deleteAutopilotTask,
  deleteCalendarItem,
  deleteProject,
  deleteThumbnail,
  listAutopilotTasks,
  listCalendarItems,
  listGrowthReports,
  listProjects,
  listThumbnails,
  loadImportedAnalytics,
  loadUserProfile,
  saveAutopilotTask,
  saveCalendarItem,
  saveGrowthReport,
  saveImportedAnalytics,
  saveProject,
  saveThumbnail,
  toggleAutopilotTask,
  updateCalendarItemStatus,
  updateUserProfile,
} from '../services/storage';

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  loadingData: boolean;
  authError: string | null;
  aiLimitNotice: FreeTierLimitEvent | null;
  dismissAiLimitNotice: () => void;
  profile: UserProfile;
  planLimits: PlanLimits;
  integrations: IntegrationStatusMap | null;
  projects: VideoProject[];
  thumbnails: SavedThumbnail[];
  calendarItems: CalendarItem[];
  growthReports: GrowthReportRecord[];
  autopilotTasks: AutopilotTask[];
  importedAnalytics: ImportedChannelAnalytics | null;
  updateImportedAnalytics: (data: ImportedChannelAnalytics | null) => Promise<void>;
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  draftTopicSeed: string;
  draftFormatSeed: 'shorts' | 'long';
  launchFactoryWithTopic: (topic: string, format?: 'shorts' | 'long') => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveProfileChanges: (
    patch: Partial<
      Pick<
        UserProfile,
        'displayName' | 'niche' | 'channelName' | 'channelHandle' | 'preferredLanguage' | 'targetCountry'
      >
    >
  ) => Promise<void>;
  recordAiRequest: () => Promise<void>;
  recordExport: () => Promise<void>;
  addProject: (
    input: Omit<VideoProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<VideoProject>;
  removeProject: (id: string) => Promise<void>;
  addThumbnail: (
    input: Omit<SavedThumbnail, 'id' | 'ownerId' | 'createdAt'>
  ) => Promise<SavedThumbnail>;
  removeThumbnail: (id: string) => Promise<void>;
  addCalendarItem: (
    input: Omit<CalendarItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<CalendarItem>;
  setCalendarStatus: (id: string, status: CalendarItem['status']) => Promise<void>;
  removeCalendarItem: (id: string) => Promise<void>;
  addGrowthReport: (
    input: Omit<GrowthReportRecord, 'id' | 'ownerId' | 'createdAt'>
  ) => Promise<GrowthReportRecord>;
  addAutopilotTask: (
    input: Omit<AutopilotTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<AutopilotTask>;
  toggleTask: (id: string, completed: boolean) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [aiLimitNotice, setAiLimitNotice] = useState<FreeTierLimitEvent | null>(null);

  const [profile, setProfile] = useState<UserProfile>(createDefaultLocalProfile);
  const [integrations, setIntegrations] = useState<IntegrationStatusMap | null>(null);
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [thumbnails, setThumbnails] = useState<SavedThumbnail[]>([]);
  const [calendarItems, setCalendarItems] = useState<CalendarItem[]>([]);
  const [growthReports, setGrowthReports] = useState<GrowthReportRecord[]>([]);
  const [autopilotTasks, setAutopilotTasks] = useState<AutopilotTask[]>([]);
  const [importedAnalytics, setImportedAnalytics] = useState<ImportedChannelAnalytics | null>(null);

  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [draftTopicSeed, setDraftTopicSeed] = useState('');
  const [draftFormatSeed, setDraftFormatSeed] = useState<'shorts' | 'long'>('long');

  useEffect(() => {
    fetchIntegrationStatus()
      .then(setIntegrations)
      .catch(() => setIntegrations(null));
  }, []);

  useEffect(() => {
    return subscribeFreeTierLimit((evt) => {
      setAiLimitNotice(evt);
    });
  }, []);

  useEffect(() => {
    if (!aiLimitNotice?.retryAfterSeconds || aiLimitNotice.retryAfterSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setAiLimitNotice((prev) => {
        if (!prev || !prev.retryAfterSeconds) return prev;
        if (prev.retryAfterSeconds <= 1) {
          return { ...prev, retryAfterSeconds: 0 };
        }
        return { ...prev, retryAfterSeconds: prev.retryAfterSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [aiLimitNotice?.retryAfterSeconds]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const hydrateWorkspace = useCallback(async (fbUser: User | null) => {
    setLoadingData(true);
    const uid = fbUser?.uid || null;
    try {
      const [prof, projs, thumbs, cal, reps, tasks, imported] = await Promise.all([
        loadUserProfile(
          uid,
          fbUser
            ? {
                displayName: fbUser.displayName || 'Creator',
                email: fbUser.email || '',
                photoURL: fbUser.photoURL || '',
              }
            : undefined
        ),
        listProjects(uid),
        listThumbnails(uid),
        listCalendarItems(uid),
        listGrowthReports(uid),
        listAutopilotTasks(uid),
        loadImportedAnalytics(),
      ]);
      setProfile(prof);
      setProjects(projs);
      setThumbnails(thumbs);
      setCalendarItems(cal);
      setGrowthReports(reps);
      setAutopilotTasks(tasks);
      setImportedAnalytics(imported);
    } catch (err) {
      console.error('Failed to hydrate workspace:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    hydrateWorkspace(user);
  }, [authReady, user, hydrateWorkspace]);

  const dismissAiLimitNotice = useCallback(() => setAiLimitNotice(null), []);

  const updateImportedAnalytics = useCallback(async (data: ImportedChannelAnalytics | null) => {
    await saveImportedAnalytics(data);
    setImportedAnalytics(data);
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      setAuthError(msg);
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await fbSignOut(auth);
  };

  const uid = user?.uid || null;

  const planLimits = useMemo(
    () => PLAN_TIERS.find((p) => p.id === profile.plan) || PLAN_TIERS[0],
    [profile.plan]
  );

  const launchFactoryWithTopic = useCallback((topic: string, format: 'shorts' | 'long' = 'long') => {
    setDraftTopicSeed(topic);
    setDraftFormatSeed(format);
    setActiveModule('video-factory');
  }, []);

  const saveProfileChanges = async (
    patch: Partial<
      Pick<
        UserProfile,
        'displayName' | 'niche' | 'channelName' | 'channelHandle' | 'preferredLanguage' | 'targetCountry'
      >
    >
  ) => {
    await updateUserProfile(uid, patch);
    setProfile((prev) => ({ ...prev, ...patch, updatedAt: new Date().toISOString() }));
  };

  const recordAiRequest = async () => {
    const next = (profile.aiRequestsUsed || 0) + 1;
    setProfile((prev) => ({ ...prev, aiRequestsUsed: next }));
    await updateUserProfile(uid, { aiRequestsUsed: next }).catch(() => {});
  };

  const recordExport = async () => {
    const next = (profile.exportsCount || 0) + 1;
    setProfile((prev) => ({ ...prev, exportsCount: next }));
    await updateUserProfile(uid, { exportsCount: next }).catch(() => {});
  };

  const addProject = async (
    input: Omit<VideoProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const created = await saveProject(uid, input);
    setProjects((prev) => [created, ...prev]);
    const nextCount = projects.length + 1;
    setProfile((prev) => ({ ...prev, projectsCount: nextCount }));
    await updateUserProfile(uid, { projectsCount: nextCount }).catch(() => {});
    return created;
  };

  const removeProject = async (id: string) => {
    await deleteProject(uid, id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const addThumbnail = async (input: Omit<SavedThumbnail, 'id' | 'ownerId' | 'createdAt'>) => {
    const created = await saveThumbnail(uid, input);
    setThumbnails((prev) => [created, ...prev]);
    const nextCount = thumbnails.length + 1;
    setProfile((prev) => ({ ...prev, thumbnailsCount: nextCount }));
    await updateUserProfile(uid, { thumbnailsCount: nextCount }).catch(() => {});
    return created;
  };

  const removeThumbnail = async (id: string) => {
    await deleteThumbnail(uid, id);
    setThumbnails((prev) => prev.filter((t) => t.id !== id));
  };

  const addCalendarItem = async (
    input: Omit<CalendarItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const created = await saveCalendarItem(uid, input);
    setCalendarItems((prev) =>
      [...prev, created].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    );
    return created;
  };

  const setCalendarStatus = async (id: string, status: CalendarItem['status']) => {
    await updateCalendarItemStatus(uid, id, status);
    setCalendarItems((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  const removeCalendarItem = async (id: string) => {
    await deleteCalendarItem(uid, id);
    setCalendarItems((prev) => prev.filter((c) => c.id !== id));
  };

  const addGrowthReport = async (
    input: Omit<GrowthReportRecord, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    const created = await saveGrowthReport(uid, input);
    setGrowthReports((prev) => [created, ...prev]);
    return created;
  };

  const addAutopilotTask = async (
    input: Omit<AutopilotTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const created = await saveAutopilotTask(uid, input);
    setAutopilotTasks((prev) => [created, ...prev]);
    return created;
  };

  const toggleTask = async (id: string, completed: boolean) => {
    await toggleAutopilotTask(uid, id, completed);
    setAutopilotTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed } : t)));
  };

  const removeTask = async (id: string) => {
    await deleteAutopilotTask(uid, id);
    setAutopilotTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        authReady,
        loadingData,
        authError,
        aiLimitNotice,
        dismissAiLimitNotice,
        profile,
        planLimits,
        integrations,
        projects,
        thumbnails,
        calendarItems,
        growthReports,
        autopilotTasks,
        importedAnalytics,
        updateImportedAnalytics,
        activeModule,
        setActiveModule,
        draftTopicSeed,
        draftFormatSeed,
        launchFactoryWithTopic,
        signInWithGoogle,
        signOut,
        saveProfileChanges,
        recordAiRequest,
        recordExport,
        addProject,
        removeProject,
        addThumbnail,
        removeThumbnail,
        addCalendarItem,
        setCalendarStatus,
        removeCalendarItem,
        addGrowthReport,
        addAutopilotTask,
        toggleTask,
        removeTask,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
