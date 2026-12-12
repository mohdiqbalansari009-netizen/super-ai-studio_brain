import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { idbGet, idbSet } from '../lib/indexedDb';
import {
  AutopilotTask,
  CalendarItem,
  GrowthReportRecord,
  ImportedChannelAnalytics,
  SavedThumbnail,
  UserProfile,
  VideoProject,
} from '../lib/types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function createDefaultLocalProfile(): UserProfile {
  return {
    uid: 'local_creator',
    displayName: 'Local Creator',
    email: '',
    photoURL: '',
    plan: 'free',
    niche: 'Tech & Creator Education',
    channelName: 'My Creator Studio',
    channelHandle: '@mycreatorstudio',
    preferredLanguage: 'English',
    targetCountry: 'Global',
    aiRequestsUsed: 0,
    projectsCount: 0,
    thumbnailsCount: 0,
    exportsCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Local-only YouTube Studio CSV Analytics import (zero paid APIs!)
export async function loadImportedAnalytics(): Promise<ImportedChannelAnalytics | null> {
  return idbGet<ImportedChannelAnalytics | null>('imported_analytics', null);
}

export async function saveImportedAnalytics(
  data: ImportedChannelAnalytics | null
): Promise<void> {
  await idbSet('imported_analytics', data);
}

export async function loadUserProfile(
  uid: string | null,
  authDefaults?: { displayName: string; email: string; photoURL: string }
): Promise<UserProfile> {
  if (!uid) {
    return idbGet<UserProfile>('profile', createDefaultLocalProfile());
  }
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid,
        displayName: String(d.displayName || authDefaults?.displayName || 'Creator'),
        email: String(d.email || authDefaults?.email || ''),
        photoURL: String(d.photoURL || authDefaults?.photoURL || ''),
        plan: 'free',
        niche: String(d.niche || 'Creator Growth'),
        channelName: String(d.channelName || ''),
        channelHandle: String(d.channelHandle || ''),
        preferredLanguage: String(d.preferredLanguage || 'English'),
        targetCountry: String(d.targetCountry || 'Global'),
        aiRequestsUsed: Number(d.aiRequestsUsed || 0),
        projectsCount: Number(d.projectsCount || 0),
        thumbnailsCount: Number(d.thumbnailsCount || 0),
        exportsCount: Number(d.exportsCount || 0),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    }

    const fresh: UserProfile = {
      uid,
      displayName: (authDefaults?.displayName || 'Creator').slice(0, 100),
      email: (authDefaults?.email || '').slice(0, 160),
      photoURL: (authDefaults?.photoURL || '').slice(0, 500),
      plan: 'free',
      niche: 'Tech & Creator Education',
      channelName: '',
      channelHandle: '',
      preferredLanguage: 'English',
      targetCountry: 'Global',
      aiRequestsUsed: 0,
      projectsCount: 0,
      thumbnailsCount: 0,
      exportsCount: 0,
    };

    await setDoc(doc(db, 'users', uid), {
      ...fresh,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...fresh,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfile(
  uid: string | null,
  patch: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'niche'
      | 'channelName'
      | 'channelHandle'
      | 'preferredLanguage'
      | 'targetCountry'
      | 'aiRequestsUsed'
      | 'projectsCount'
      | 'thumbnailsCount'
      | 'exportsCount'
    >
  >
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (patch.displayName !== undefined) sanitized.displayName = patch.displayName.slice(0, 100);
  if (patch.niche !== undefined) sanitized.niche = patch.niche.slice(0, 120);
  if (patch.channelName !== undefined) sanitized.channelName = patch.channelName.slice(0, 120);
  if (patch.channelHandle !== undefined) sanitized.channelHandle = patch.channelHandle.slice(0, 80);
  if (patch.preferredLanguage !== undefined)
    sanitized.preferredLanguage = patch.preferredLanguage.slice(0, 40);
  if (patch.targetCountry !== undefined) sanitized.targetCountry = patch.targetCountry.slice(0, 60);
  if (patch.aiRequestsUsed !== undefined)
    sanitized.aiRequestsUsed = Math.max(0, Math.floor(patch.aiRequestsUsed));
  if (patch.projectsCount !== undefined)
    sanitized.projectsCount = Math.max(0, Math.floor(patch.projectsCount));
  if (patch.thumbnailsCount !== undefined)
    sanitized.thumbnailsCount = Math.max(0, Math.floor(patch.thumbnailsCount));
  if (patch.exportsCount !== undefined)
    sanitized.exportsCount = Math.max(0, Math.floor(patch.exportsCount));

  if (!uid) {
    const existing = await idbGet<UserProfile>('profile', createDefaultLocalProfile());
    await idbSet('profile', {
      ...existing,
      ...sanitized,
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Projects
export async function listProjects(uid: string | null): Promise<VideoProject[]> {
  if (!uid) return idbGet<VideoProject[]>('projects', []);
  try {
    const q = query(collection(db, 'projects'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          topic: String(data.topic || ''),
          format: data.format === 'shorts' ? 'shorts' : 'long',
          language: String(data.language || 'English'),
          country: String(data.country || 'Global'),
          duration: String(data.duration || ''),
          style: String(data.style || ''),
          audience: String(data.audience || ''),
          status: (data.status as VideoProject['status']) || 'draft',
          concept: String(data.concept || ''),
          hook: String(data.hook || ''),
          script: String(data.script || ''),
          storyboardSummary: String(data.storyboardSummary || ''),
          voiceover: String(data.voiceover || ''),
          subtitlesSrt: String(data.subtitlesSrt || ''),
          description: String(data.description || ''),
          titleOptions: Array.isArray(data.titleOptions) ? data.titleOptions : [],
          tags: Array.isArray(data.tags) ? data.tags : [],
          hashtags: Array.isArray(data.hashtags) ? data.hashtags : [],
          musicSuggestions: Array.isArray(data.musicSuggestions) ? data.musicSuggestions : [],
          imagePrompts: Array.isArray(data.imagePrompts) ? data.imagePrompts : [],
          videoPrompts: Array.isArray(data.videoPrompts) ? data.videoPrompts : [],
          thumbnailConcepts: Array.isArray(data.thumbnailConcepts) ? data.thumbnailConcepts : [],
          checklist: Array.isArray(data.checklist) ? data.checklist : [],
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as VideoProject;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}

export async function saveProject(
  uid: string | null,
  input: Omit<VideoProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<VideoProject> {
  const id = makeSafeId('proj');
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid || 'local_creator',
    title: input.title.slice(0, 200),
    topic: input.topic.slice(0, 400),
    format: input.format,
    language: input.language.slice(0, 40),
    country: input.country.slice(0, 60),
    duration: input.duration.slice(0, 40),
    style: input.style.slice(0, 80),
    audience: input.audience.slice(0, 120),
    status: input.status,
    concept: input.concept.slice(0, 2000),
    hook: input.hook.slice(0, 1200),
    script: input.script.slice(0, 25000),
    storyboardSummary: input.storyboardSummary.slice(0, 10000),
    voiceover: input.voiceover.slice(0, 15000),
    subtitlesSrt: input.subtitlesSrt.slice(0, 15000),
    description: input.description.slice(0, 6000),
    titleOptions: input.titleOptions.slice(0, 10),
    tags: input.tags.slice(0, 25),
    hashtags: input.hashtags.slice(0, 20),
    musicSuggestions: input.musicSuggestions.slice(0, 10),
    imagePrompts: input.imagePrompts.slice(0, 10),
    videoPrompts: input.videoPrompts.slice(0, 10),
    thumbnailConcepts: input.thumbnailConcepts.slice(0, 6),
    checklist: input.checklist.slice(0, 20),
  };

  if (!uid) {
    const item: VideoProject = { id, ...payload, createdAt: now, updatedAt: now };
    const prev = await idbGet<VideoProject[]>('projects', []);
    await idbSet('projects', [item, ...prev].slice(0, 200));
    return item;
  }

  try {
    await setDoc(doc(db, 'projects', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: now, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `projects/${id}`);
  }
}

export async function deleteProject(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const prev = await idbGet<VideoProject[]>('projects', []);
    await idbSet(
      'projects',
      prev.filter((p) => p.id !== id)
    );
    return;
  }
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
}

// Thumbnails
export async function listThumbnails(uid: string | null): Promise<SavedThumbnail[]> {
  if (!uid) return idbGet<SavedThumbnail[]>('thumbnails', []);
  try {
    const q = query(collection(db, 'thumbnails'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          projectTitle: String(data.projectTitle || ''),
          headline: String(data.headline || ''),
          subheadline: String(data.subheadline || ''),
          aspectRatio: data.aspectRatio === '9:16' ? '9:16' : '16:9',
          language: String(data.language || 'English'),
          visualStyle: String(data.visualStyle || ''),
          themeId: String(data.themeId || 'tech-indigo'),
          promptText: String(data.promptText || ''),
          abHypothesis: String(data.abHypothesis || ''),
          createdAt: toIsoString(data.createdAt),
        } as SavedThumbnail;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'thumbnails');
  }
}

export async function saveThumbnail(
  uid: string | null,
  input: Omit<SavedThumbnail, 'id' | 'ownerId' | 'createdAt'>
): Promise<SavedThumbnail> {
  const id = makeSafeId('thumb');
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid || 'local_creator',
    projectTitle: input.projectTitle.slice(0, 200),
    headline: input.headline.slice(0, 120),
    subheadline: input.subheadline.slice(0, 160),
    aspectRatio: input.aspectRatio,
    language: input.language.slice(0, 40),
    visualStyle: input.visualStyle.slice(0, 80),
    themeId: input.themeId.slice(0, 60),
    promptText: input.promptText.slice(0, 2000),
    abHypothesis: input.abHypothesis.slice(0, 600),
  };

  if (!uid) {
    const item: SavedThumbnail = { id, ...payload, createdAt: now };
    const prev = await idbGet<SavedThumbnail[]>('thumbnails', []);
    await idbSet('thumbnails', [item, ...prev].slice(0, 200));
    return item;
  }

  try {
    await setDoc(doc(db, 'thumbnails', id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `thumbnails/${id}`);
  }
}

export async function deleteThumbnail(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const prev = await idbGet<SavedThumbnail[]>('thumbnails', []);
    await idbSet(
      'thumbnails',
      prev.filter((t) => t.id !== id)
    );
    return;
  }
  try {
    await deleteDoc(doc(db, 'thumbnails', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `thumbnails/${id}`);
  }
}

// Content Calendar
export async function listCalendarItems(uid: string | null): Promise<CalendarItem[]> {
  if (!uid) return idbGet<CalendarItem[]>('calendar', []);
  try {
    const q = query(collection(db, 'calendarItems'), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          format: data.format === 'shorts' ? 'shorts' : 'long',
          scheduledDate: String(data.scheduledDate || ''),
          scheduledTime: String(data.scheduledTime || '18:00'),
          status: (data.status as CalendarItem['status']) || 'idea',
          notes: String(data.notes || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as CalendarItem;
      })
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'calendarItems');
  }
}

export async function saveCalendarItem(
  uid: string | null,
  input: Omit<CalendarItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<CalendarItem> {
  const id = makeSafeId('cal');
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid || 'local_creator',
    title: input.title.slice(0, 200),
    format: input.format,
    scheduledDate: input.scheduledDate.slice(0, 30),
    scheduledTime: input.scheduledTime.slice(0, 20),
    status: input.status,
    notes: input.notes.slice(0, 1000),
  };

  if (!uid) {
    const item: CalendarItem = { id, ...payload, createdAt: now, updatedAt: now };
    const prev = await idbGet<CalendarItem[]>('calendar', []);
    await idbSet('calendar', [...prev, item].slice(0, 120));
    return item;
  }

  try {
    await setDoc(doc(db, 'calendarItems', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: now, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `calendarItems/${id}`);
  }
}

export async function updateCalendarItemStatus(
  uid: string | null,
  id: string,
  status: CalendarItem['status']
): Promise<void> {
  if (!uid) {
    const prev = await idbGet<CalendarItem[]>('calendar', []);
    await idbSet(
      'calendar',
      prev.map((c) => (c.id === id ? { ...c, status, updatedAt: new Date().toISOString() } : c))
    );
    return;
  }
  try {
    await updateDoc(doc(db, 'calendarItems', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `calendarItems/${id}`);
  }
}

export async function deleteCalendarItem(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const prev = await idbGet<CalendarItem[]>('calendar', []);
    await idbSet(
      'calendar',
      prev.filter((c) => c.id !== id)
    );
    return;
  }
  try {
    await deleteDoc(doc(db, 'calendarItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `calendarItems/${id}`);
  }
}

// Growth Reports
export async function listGrowthReports(uid: string | null): Promise<GrowthReportRecord[]> {
  if (!uid) return idbGet<GrowthReportRecord[]>('reports', []);
  try {
    const q = query(collection(db, 'growthReports'), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          dataSource: (data.dataSource as GrowthReportRecord['dataSource']) || 'workspace_activity',
          summary: String(data.summary || ''),
          recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
          createdAt: toIsoString(data.createdAt),
        } as GrowthReportRecord;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'growthReports');
  }
}

export async function saveGrowthReport(
  uid: string | null,
  input: Omit<GrowthReportRecord, 'id' | 'ownerId' | 'createdAt'>
): Promise<GrowthReportRecord> {
  const id = makeSafeId('rep');
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid || 'local_creator',
    title: input.title.slice(0, 200),
    dataSource: input.dataSource,
    summary: input.summary.slice(0, 4000),
    recommendations: input.recommendations.slice(0, 15),
  };

  if (!uid) {
    const item: GrowthReportRecord = { id, ...payload, createdAt: now };
    const prev = await idbGet<GrowthReportRecord[]>('reports', []);
    await idbSet('reports', [item, ...prev].slice(0, 60));
    return item;
  }

  try {
    await setDoc(doc(db, 'growthReports', id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `growthReports/${id}`);
  }
}

// Autopilot Tasks
export async function listAutopilotTasks(uid: string | null): Promise<AutopilotTask[]> {
  if (!uid) return idbGet<AutopilotTask[]>('tasks', []);
  try {
    const q = query(collection(db, 'autopilotTasks'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          title: String(data.title || ''),
          category: (data.category as AutopilotTask['category']) || 'daily',
          priority: (data.priority as AutopilotTask['priority']) || 'medium',
          completed: Boolean(data.completed),
          dueDate: String(data.dueDate || ''),
          reason: String(data.reason || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as AutopilotTask;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'autopilotTasks');
  }
}

export async function saveAutopilotTask(
  uid: string | null,
  input: Omit<AutopilotTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<AutopilotTask> {
  const id = makeSafeId('task');
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid || 'local_creator',
    title: input.title.slice(0, 200),
    category: input.category,
    priority: input.priority,
    completed: Boolean(input.completed),
    dueDate: input.dueDate.slice(0, 30),
    reason: input.reason.slice(0, 600),
  };

  if (!uid) {
    const item: AutopilotTask = { id, ...payload, createdAt: now, updatedAt: now };
    const prev = await idbGet<AutopilotTask[]>('tasks', []);
    await idbSet('tasks', [item, ...prev].slice(0, 120));
    return item;
  }

  try {
    await setDoc(doc(db, 'autopilotTasks', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...payload, createdAt: now, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `autopilotTasks/${id}`);
  }
}

export async function toggleAutopilotTask(
  uid: string | null,
  id: string,
  completed: boolean
): Promise<void> {
  if (!uid) {
    const prev = await idbGet<AutopilotTask[]>('tasks', []);
    await idbSet(
      'tasks',
      prev.map((t) => (t.id === id ? { ...t, completed, updatedAt: new Date().toISOString() } : t))
    );
    return;
  }
  try {
    await updateDoc(doc(db, 'autopilotTasks', id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `autopilotTasks/${id}`);
  }
}

export async function deleteAutopilotTask(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const prev = await idbGet<AutopilotTask[]>('tasks', []);
    await idbSet(
      'tasks',
      prev.filter((t) => t.id !== id)
    );
    return;
  }
  try {
    await deleteDoc(doc(db, 'autopilotTasks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `autopilotTasks/${id}`);
  }
}
