import { Task, NotificationAlert } from '../types';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Play a soothing, harmonic double chime via Web Audio API.
 * No external audio files or MP3 dependencies needed.
 */
export function playChimeSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Tone 1: 784 Hz (G5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(784, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.2, now + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);

    // Tone 2: 1046.5 Hz (C6) slightly delayed
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.5, now + 0.12);
    gain2.gain.setValueAtTime(0, now + 0.12);
    gain2.gain.linearRampToValueAtTime(0.25, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.85);
  } catch (err) {
    console.warn('Audio chime playback omitted or blocked:', err);
  }
}

/**
 * Request Web Notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function hasNotificationPermission(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  return Notification.permission === 'granted';
}

/**
 * Show native browser push/desktop notification
 */
export function showSystemNotification(title: string, body: string): void {
  if (!hasNotificationPermission()) return;
  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/icon.svg',
      tag: `auratask-${Date.now()}`,
    });
  } catch (err) {
    console.warn('System notification error:', err);
  }
}

/**
 * Calculate the exact timestamp when a task reminder should fire
 */
export function getTaskReminderTimestamp(task: Task): number | null {
  if (!task.reminder?.enabled || task.completed) return null;

  if (task.reminder.offsetMinutes === -1 && task.reminder.customDateTime) {
    const t = new Date(task.reminder.customDateTime).getTime();
    return isNaN(t) ? null : t;
  }

  if (!task.dueDate) return null;

  const timePart = task.dueTime || '09:00';
  const dueDateTimeStr = `${task.dueDate}T${timePart}:00`;
  const dueTimeMs = new Date(dueDateTimeStr).getTime();

  if (isNaN(dueTimeMs)) return null;

  const offsetMs = (task.reminder.offsetMinutes || 0) * 60 * 1000;
  return dueTimeMs - offsetMs;
}

/**
 * Check if any tasks need a reminder alert right now
 */
export function checkPendingTaskReminders(tasks: Task[]): {
  triggeredAlerts: NotificationAlert[];
  updatedTasks: Task[];
} {
  const now = Date.now();
  const triggeredAlerts: NotificationAlert[] = [];
  let tasksChanged = false;

  const updatedTasks = tasks.map((task) => {
    if (task.completed || !task.reminder?.enabled || task.reminder.notified) {
      return task;
    }

    const reminderTs = getTaskReminderTimestamp(task);
    if (!reminderTs) return task;

    // Trigger if reminder time has arrived (within the last 2 hours to avoid ancient backlog blasts)
    if (now >= reminderTs && now - reminderTs < 2 * 60 * 60 * 1000) {
      tasksChanged = true;
      triggeredAlerts.push({
        id: `alert-${task.id}-${now}`,
        taskId: task.id,
        taskTitle: task.title,
        dueText: task.dueTime ? `Due today at ${task.dueTime}` : `Due today (${task.dueDate})`,
        timestamp: now,
      });

      return {
        ...task,
        reminder: {
          ...task.reminder,
          notified: true,
        },
      };
    }

    return task;
  });

  return {
    triggeredAlerts,
    updatedTasks: tasksChanged ? updatedTasks : tasks,
  };
}
