const DB_NAME = 'super_ai_youtube_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const LEGACY_PREFIX = 'super_ai_yt_v1_';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB'));
    };
  });
  return dbPromise;
}

export async function idbGet<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDb();
    const val = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
    if (val !== undefined) return val;

    // Seamless migration from legacy localStorage if present
    try {
      const legacy = localStorage.getItem(LEGACY_PREFIX + key);
      if (legacy) {
        const parsed = JSON.parse(legacy) as T;
        await idbSet(key, parsed);
        return parsed;
      }
    } catch {
      // Ignore legacy parse issues
    }
    return fallback;
  } catch {
    // Fallback to localStorage if IndexedDB is blocked in private mode
    try {
      const raw = localStorage.getItem(LEGACY_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(LEGACY_PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function estimateLocalStorageUsageMb(): Promise<{ usedMb: number; quotaMb: number } | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedMb: Number(((est.usage || 0) / (1024 * 1024)).toFixed(2)),
        quotaMb: Number(((est.quota || 0) / (1024 * 1024)).toFixed(0)),
      };
    }
  } catch {
    // Unsupported browser
  }
  return null;
}
