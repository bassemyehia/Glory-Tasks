import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Plus,
  Check,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Calendar,
} from 'lucide-react';
import { Task, Priority } from '../types';

interface QuickWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onToggleComplete: (task: Task) => void;
  onQuickAdd: (title: string, priority: Priority) => void;
  onOpenTaskModal: () => void;
}

export const QuickWidget: React.FC<QuickWidgetProps> = ({
  isOpen,
  onClose,
  tasks,
  onToggleComplete,
  onQuickAdd,
  onOpenTaskModal,
}) => {
  const [quickText, setQuickText] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('p1');
  const [isMinimized, setIsMinimized] = useState(false);

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter((t) => !t.completed && (t.dueDate === todayStr || !t.dueDate)).slice(0, 5);
  const remainingCount = tasks.filter((t) => !t.completed).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    onQuickAdd(quickText.trim(), quickPriority);
    setQuickText('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 max-w-sm w-[340px] animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-2xl backdrop-blur-md overflow-hidden">
        {/* Widget Top Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 dark:border-slate-800/80 bg-stone-50/50 dark:bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-blue-600 flex items-center justify-center text-white">
              <Sparkles className="w-3 h-3" />
            </div>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              Quick Focus Widget
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
              {remainingCount} due
            </span>
          </div>

          <div className="flex items-center gap-1 text-stone-400 dark:text-slate-500">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
              title={isMinimized ? 'Expand' : 'Minimize'}
            >
              {isMinimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
              title="Close widget"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Widget Expandable Body */}
        {!isMinimized && (
          <div className="p-3.5 space-y-3">
            {/* Quick Add Form */}
            <form onSubmit={handleAdd} className="flex items-center gap-1.5">
              <select
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value as Priority)}
                className="text-[11px] font-mono font-bold px-1.5 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-stone-200 dark:border-slate-700 focus:outline-none cursor-pointer"
                title="Priority"
              >
                <option value="p1">P1</option>
                <option value="p2">P2</option>
                <option value="p3">P3</option>
                <option value="p4">P4</option>
              </select>

              <input
                type="text"
                placeholder="Capture quick task..."
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />

              <button
                type="submit"
                disabled={!quickText.trim()}
                className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                title="Add task"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Checklist */}
            <div className="space-y-1 pt-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                Top Focus ({todayTasks.length})
              </div>

              {todayTasks.length === 0 ? (
                <div className="py-4 text-center text-xs text-stone-400 dark:text-slate-500">
                  No priority tasks remaining!
                </div>
              ) : (
                <div className="space-y-1">
                  {todayTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800/60 group transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          onClick={() => onToggleComplete(t)}
                          className="w-4 h-4 rounded border border-stone-300 dark:border-slate-600 flex items-center justify-center hover:border-blue-500 transition-colors cursor-pointer shrink-0"
                        >
                          {t.completed && <Check className="w-3 h-3 text-blue-600" />}
                        </button>
                        <span className="text-xs text-slate-800 dark:text-slate-200 truncate">
                          {t.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-400 shrink-0">
                        {t.priority.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Detailed task modal shortcut */}
            <button
              onClick={() => {
                onClose();
                onOpenTaskModal();
              }}
              className="w-full py-1.5 text-center text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open Full Task Composer →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
