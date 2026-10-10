import React from 'react';
import { Bell, Check, Clock, X } from 'lucide-react';
import { NotificationAlert } from '../types';

interface ToastNotificationProps {
  alert: NotificationAlert | null;
  onComplete: (taskId: string) => void;
  onSnooze: (taskId: string, minutes: number) => void;
  onDismiss: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  alert,
  onComplete,
  onSnooze,
  onDismiss,
}) => {
  if (!alert) return null;

  return (
    <div
      role="alert"
      className="fixed top-5 right-5 z-50 max-w-sm w-full animate-in fade-in slide-in-from-top-4 duration-200"
    >
      <div className="rounded-xl border border-blue-500/30 bg-slate-900/95 text-white p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-blue-400">
            <Bell className="w-4 h-4 shrink-0 animate-bounce" />
            <span className="text-xs font-semibold uppercase tracking-wider">Task Reminder</span>
          </div>
          <button
            onClick={onDismiss}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2 text-sm font-medium text-slate-100 line-clamp-2">
          {alert.taskTitle}
        </p>
        <p className="mt-0.5 text-xs text-slate-400">
          {alert.dueText}
        </p>

        <div className="mt-3.5 flex items-center gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={() => onComplete(alert.taskId)}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Complete</span>
          </button>
          <button
            onClick={() => onSnooze(alert.taskId, 10)}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Snooze 10m</span>
          </button>
        </div>
      </div>
    </div>
  );
};
