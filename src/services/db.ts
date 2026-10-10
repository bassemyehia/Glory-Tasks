import { Task, VaultMeta } from '../types';

const DB_NAME = 'AuraTask_Encrypted_DB';
const DB_VERSION = 1;
const STORE_TASKS = 'tasks';
const STORE_META = 'vault_meta';
const STORE_QUEUE = 'sync_queue';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_TASKS)) {
        const taskStore = db.createObjectStore(STORE_TASKS, { keyPath: 'id' });
        taskStore.createIndex('order', 'order', { unique: false });
        taskStore.createIndex('completed', 'completed', { unique: false });
        taskStore.createIndex('priority', 'priority', { unique: false });
        taskStore.createIndex('dueDate', 'dueDate', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// LocalStorage fallback wrappers for maximum resilience
const LS_TASKS_KEY = 'auratask_local_tasks_backup';
const LS_META_KEY = 'auratask_local_vault_meta';

export async function getAllTasks(): Promise<Task[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_TASKS, 'readonly');
      const store = tx.objectStore(STORE_TASKS);
      const request = store.getAll();
      request.onsuccess = () => {
        const tasks = (request.result as Task[]) || [];
        tasks.sort((a, b) => a.order - b.order);
        resolve(tasks);
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    const raw = localStorage.getItem(LS_TASKS_KEY);
    if (!raw) return [];
    try {
      const tasks = JSON.parse(raw) as Task[];
      tasks.sort((a, b) => a.order - b.order);
      return tasks;
    } catch {
      return [];
    }
  }
}

export async function saveTask(task: Task): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TASKS, 'readwrite');
      const store = tx.objectStore(STORE_TASKS);
      store.put(task);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }

  // Also sync backup in localStorage
  try {
    const current = await getAllTasks();
    const idx = current.findIndex((t) => t.id === task.id);
    if (idx >= 0) {
      current[idx] = task;
    } else {
      current.push(task);
    }
    localStorage.setItem(LS_TASKS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export async function saveAllTasks(tasks: Task[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TASKS, 'readwrite');
      const store = tx.objectStore(STORE_TASKS);
      store.clear();
      for (const t of tasks) {
        store.put(t);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }
  localStorage.setItem(LS_TASKS_KEY, JSON.stringify(tasks));
}

export async function deleteTask(taskId: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TASKS, 'readwrite');
      const store = tx.objectStore(STORE_TASKS);
      store.delete(taskId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }
  try {
    const current = await getAllTasks();
    const filtered = current.filter((t) => t.id !== taskId);
    localStorage.setItem(LS_TASKS_KEY, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

export async function getVaultMeta(): Promise<VaultMeta | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const store = tx.objectStore(STORE_META);
      const req = store.get('current_vault');
      req.onsuccess = () => resolve(req.result ? req.result.data : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    const raw = localStorage.getItem(LS_META_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function saveVaultMeta(meta: VaultMeta): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      const store = tx.objectStore(STORE_META);
      store.put({ key: 'current_vault', data: meta });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }
  localStorage.setItem(LS_META_KEY, JSON.stringify(meta));
}

// Initial starter tasks showcasing priorities, recurrence, and reminders
export function getInitialSeedTasks(): Task[] {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  return [
    {
      id: 'task-seed-1',
      title: 'Review quarterly architecture and system roadmap',
      notes: 'High-priority executive strategic review. Verify encryption standards and offline replication.',
      priority: 'p1',
      completed: false,
      dueDate: todayStr,
      dueTime: '10:30',
      order: 0,
      recurrence: {
        frequency: 'weekly',
        onCompletion: true,
      },
      reminder: {
        enabled: true,
        offsetMinutes: 15,
      },
      tags: ['Engineering', 'Strategy'],
      listId: 'work',
      createdAt: new Date(now.getTime() - 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task-seed-2',
      title: 'Morning deep work session: 90m uninterrupted focus',
      notes: 'No communications, phone on silent, focus on critical path implementation.',
      priority: 'p2',
      completed: false,
      dueDate: todayStr,
      dueTime: '08:00',
      order: 1,
      recurrence: {
        frequency: 'weekdays',
        onCompletion: true,
      },
      reminder: {
        enabled: true,
        offsetMinutes: 0,
      },
      tags: ['Focus', 'Habit'],
      listId: 'inbox',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task-seed-3',
      title: 'Deploy end-to-end encrypted sync to secondary tablet',
      notes: 'Use the vault sync code to verify seamless multi-device encryption.',
      priority: 'p1',
      completed: false,
      dueDate: todayStr,
      dueTime: '14:00',
      order: 2,
      reminder: {
        enabled: true,
        offsetMinutes: 60,
      },
      tags: ['Security', 'Sync'],
      listId: 'work',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task-seed-4',
      title: 'Hydration & postural alignment check',
      notes: 'Ergonomic stretch and drink 500ml water.',
      priority: 'p3',
      completed: true,
      completedAt: new Date(now.getTime() - 3600000).toISOString(),
      dueDate: todayStr,
      dueTime: '09:00',
      order: 3,
      recurrence: {
        frequency: 'daily',
        onCompletion: true,
      },
      tags: ['Health'],
      listId: 'personal',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task-seed-5',
      title: 'Weekly data archive & CSV backup export',
      notes: 'Archive tasks into personal storage for historical compliance.',
      priority: 'p4',
      completed: false,
      dueDate: tomorrowStr,
      dueTime: '17:00',
      order: 4,
      recurrence: {
        frequency: 'weekly',
        onCompletion: false,
      },
      reminder: {
        enabled: true,
        offsetMinutes: 1440,
      },
      tags: ['Maintenance'],
      listId: 'inbox',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}
