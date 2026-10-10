export type Priority = 'p1' | 'p2' | 'p3' | 'p4';

export type RecurrenceFrequency = 'daily' | 'weekdays' | 'weekly' | 'biweekly' | 'monthly' | 'custom';

export interface RecurrenceConfig {
  frequency: RecurrenceFrequency;
  intervalDays?: number; // used if frequency === 'custom'
  selectedDays?: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  onCompletion: boolean; // true = schedule next relative to completion date; false = strict calendar interval
  nextDueDate?: string;
}

export interface ReminderConfig {
  enabled: boolean;
  offsetMinutes: number; // 0 = at time of due date, 15 = 15m before, 60 = 1h before, 1440 = 1d before, -1 = custom
  customDateTime?: string; // ISO string if custom
  notified?: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  completed: boolean;
  completedAt?: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm (24h)
  order: number; // for drag & drop custom sort
  recurrence?: RecurrenceConfig;
  reminder?: ReminderConfig;
  tags?: string[];
  listId: string; // 'inbox', 'work', 'personal', etc.
  createdAt: string;
  updatedAt: string;
}

export type ViewMode = 'all' | 'today' | 'upcoming' | 'matrix' | 'insights' | 'completed';

export interface DailyFocusLog {
  date: string; // YYYY-MM-DD
  focusMinutes: number;
  completedTasksCount: number;
}

export interface VaultMeta {
  vaultId: string;
  salt: string; // base64 salt for PBKDF2
  keyHint?: string;
  createdAt: string;
  lastSyncedAt?: string;
  revision: number;
}

export interface EncryptedBundle {
  ciphertext: string; // base64
  iv: string; // base64
  salt: string; // base64
  version: number;
}

export interface SyncState {
  isSyncing: boolean;
  lastSyncedAt: string | null;
  status: 'idle' | 'syncing' | 'synced' | 'error' | 'offline';
  error: string | null;
  unpushedChanges: number;
  vaultId: string;
}

export interface NotificationAlert {
  id: string;
  taskId: string;
  taskTitle: string;
  dueText: string;
  timestamp: number;
}
