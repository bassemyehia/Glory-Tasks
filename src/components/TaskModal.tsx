import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  Repeat,
  Bell,
  Tag,
  AlertCircle,
  Check,
} from 'lucide-react';
import { Task, Priority, RecurrenceFrequency, RecurrenceConfig, ReminderConfig } from '../types';
import { requestNotificationPermission, hasNotificationPermission } from '../services/notifications';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
  initialTask?: Task | null;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTask,
}) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('p2');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  // Recurrence
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('daily');
  const [customDays, setCustomDays] = useState(3);
  const [onCompletionSchedule, setOnCompletionSchedule] = useState(true);

  // Reminders
  const [isReminderEnabled, setIsReminderEnabled] = useState(false);
  const [reminderOffset, setReminderOffset] = useState<number>(15);
  const [customReminderTime, setCustomReminderTime] = useState('');
  const [notificationPermissionState, setNotificationPermissionState] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermissionState(Notification.permission);
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setNotes(initialTask.notes || '');
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate || '');
      setDueTime(initialTask.dueTime || '');
      setTagsInput(initialTask.tags ? initialTask.tags.join(', ') : '');

      if (initialTask.recurrence) {
        setIsRecurring(true);
        setRecurrenceFreq(initialTask.recurrence.frequency);
        setCustomDays(initialTask.recurrence.intervalDays || 3);
        setOnCompletionSchedule(initialTask.recurrence.onCompletion);
      } else {
        setIsRecurring(false);
      }

      if (initialTask.reminder?.enabled) {
        setIsReminderEnabled(true);
        setReminderOffset(initialTask.reminder.offsetMinutes);
        setCustomReminderTime(initialTask.reminder.customDateTime || '');
      } else {
        setIsReminderEnabled(false);
        setReminderOffset(15);
      }
    } else {
      // Default new task setup
      setTitle('');
      setNotes('');
      setPriority('p2');
      const today = new Date().toISOString().split('T')[0];
      setDueDate(today);
      setDueTime('10:00');
      setTagsInput('');
      setIsRecurring(false);
      setRecurrenceFreq('daily');
      setOnCompletionSchedule(true);
      setIsReminderEnabled(false);
      setReminderOffset(15);
    }
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const handleEnableReminder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setIsReminderEnabled(checked);
    if (checked && !hasNotificationPermission()) {
      const res = await requestNotificationPermission();
      setNotificationPermissionState(res);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    let recurrenceConfig: RecurrenceConfig | undefined;
    if (isRecurring) {
      recurrenceConfig = {
        frequency: recurrenceFreq,
        intervalDays: recurrenceFreq === 'custom' ? Number(customDays) : undefined,
        onCompletion: onCompletionSchedule,
      };
    }

    let reminderConfig: ReminderConfig | undefined;
    if (isReminderEnabled) {
      reminderConfig = {
        enabled: true,
        offsetMinutes: reminderOffset,
        customDateTime: reminderOffset === -1 ? customReminderTime : undefined,
        notified: false,
      };
    }

    onSave({
      ...(initialTask || {}),
      title: title.trim(),
      notes: notes.trim() || undefined,
      priority,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      tags,
      recurrence: recurrenceConfig,
      reminder: reminderConfig,
      updatedAt: new Date().toISOString(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. Complete quarterly engineering retrospective"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
              Notes & Subtext
            </label>
            <textarea
              rows={2}
              placeholder="Add details, criteria, or links..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Priority Level Segmented Control */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
              Priority Level
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'p1', label: 'P1 Urgent', color: 'border-rose-400 text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20' },
                { id: 'p2', label: 'P2 High', color: 'border-amber-400 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20' },
                { id: 'p3', label: 'P3 Normal', color: 'border-blue-400 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20' },
                { id: 'p4', label: 'P4 Low', color: 'border-stone-400 text-stone-600 dark:text-slate-400 bg-stone-100/50 dark:bg-slate-800/50' },
              ].map((p) => {
                const isSelected = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id as Priority)}
                    className={`py-2 px-1 text-center rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? `${p.color} ring-2 ring-blue-500 shadow-xs font-bold`
                        : 'border-stone-200 dark:border-slate-800 text-stone-500 hover:text-slate-800 dark:hover:text-slate-200 bg-stone-50/50 dark:bg-slate-800/30'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule: Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
                Due Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
                Due Time
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Recurring Tasks Configuration */}
          <div className="p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-800/30 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <Repeat className="w-3.5 h-3.5 text-blue-500" />
                <span>Recurring Task</span>
              </label>
              {isRecurring && (
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                  Active
                </span>
              )}
            </div>

            {isRecurring && (
              <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-slate-800 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-slate-400 mb-1">
                    Frequency
                  </label>
                  <select
                    value={recurrenceFreq}
                    onChange={(e) => setRecurrenceFreq(e.target.value as RecurrenceFrequency)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="daily">Daily (Every day)</option>
                    <option value="weekdays">Weekdays (Mon–Fri)</option>
                    <option value="weekly">Weekly (Every 7 days)</option>
                    <option value="biweekly">Bi-weekly (Every 14 days)</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom interval</option>
                  </select>
                </div>

                {recurrenceFreq === 'custom' && (
                  <div className="flex items-center gap-2">
                    <span className="text-stone-500">Every</span>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={customDays}
                      onChange={(e) => setCustomDays(Number(e.target.value))}
                      className="w-20 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                    <span className="text-stone-500">days</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="onCompletion"
                    checked={onCompletionSchedule}
                    onChange={(e) => setOnCompletionSchedule(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer"
                  />
                  <label htmlFor="onCompletion" className="text-[11px] text-stone-600 dark:text-slate-300 cursor-pointer">
                    Schedule next occurrence upon completion (habit style)
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Customizable Notification Reminders */}
          <div className="p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-800/30 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isReminderEnabled}
                  onChange={handleEnableReminder}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <Bell className="w-3.5 h-3.5 text-amber-500" />
                <span>Notification Reminder</span>
              </label>
              {isReminderEnabled && (
                <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Chime + Alert
                </span>
              )}
            </div>

            {isReminderEnabled && (
              <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-slate-800 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-slate-400 mb-1">
                    Reminder Offset
                  </label>
                  <select
                    value={reminderOffset}
                    onChange={(e) => setReminderOffset(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value={0}>At time of event (0m)</option>
                    <option value={15}>15 minutes before</option>
                    <option value={30}>30 minutes before</option>
                    <option value={60}>1 hour before</option>
                    <option value={1440}>1 day before</option>
                    <option value={-1}>Custom specific date & time</option>
                  </select>
                </div>

                {reminderOffset === -1 && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 dark:text-slate-400 mb-1">
                      Custom Reminder Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={customReminderTime}
                      onChange={(e) => setCustomReminderTime(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                {notificationPermissionState === 'denied' && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Browser notifications blocked. In-app audio chime will still play.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-1.5">
              Tags (comma separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Retrospective, Team, Q4"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all cursor-pointer"
            >
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
