import React from 'react';
import {
  GripVertical,
  Check,
  Repeat,
  Bell,
  Calendar,
  Clock,
  Trash2,
  Edit2,
  FileText,
} from 'lucide-react';
import { Task, Priority } from '../types';
import { getRecurrenceLabel } from '../services/recurrence';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onChangePriority: (taskId: string, priority: Priority) => void;
  // Drag and drop props
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent, id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDragEnd?: (e: React.DragEvent) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
  onChangePriority,
  isDragging,
  onDragStart,
  onDragOver,
  onDragEnd,
}) => {
  const recurrenceLabel = getRecurrenceLabel(task.recurrence);

  const priorityStyles: Record<Priority, { label: string; textClass: string; borderClass: string; bgClass: string }> = {
    p1: { label: 'P1', textClass: 'text-rose-600 dark:text-rose-400 font-semibold', borderClass: 'border-rose-400', bgClass: 'bg-rose-500/10' },
    p2: { label: 'P2', textClass: 'text-amber-600 dark:text-amber-400 font-semibold', borderClass: 'border-amber-400', bgClass: 'bg-amber-500/10' },
    p3: { label: 'P3', textClass: 'text-blue-600 dark:text-blue-400 font-semibold', borderClass: 'border-blue-400', bgClass: 'bg-blue-500/10' },
    p4: { label: 'P4', textClass: 'text-stone-500 dark:text-slate-400 font-semibold', borderClass: 'border-stone-400', bgClass: 'bg-stone-500/10' },
  };

  const currentPriority = priorityStyles[task.priority] || priorityStyles.p3;

  // Due date display & overdue check
  let isOverdue = false;
  let formattedDue: string | null = null;
  if (task.dueDate) {
    const today = new Date().toISOString().split('T')[0];
    if (!task.completed && task.dueDate < today) {
      isOverdue = true;
    }
    if (task.dueDate === today) {
      formattedDue = 'Today';
    } else {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      if (task.dueDate === tomorrow) {
        formattedDue = 'Tomorrow';
      } else {
        formattedDue = task.dueDate;
      }
    }
    if (task.dueTime) {
      formattedDue += ` at ${task.dueTime}`;
    }
  }

  const cyclePriority = (e: React.MouseEvent) => {
    e.stopPropagation();
    const cycle: Priority[] = ['p1', 'p2', 'p3', 'p4'];
    const nextIdx = (cycle.indexOf(task.priority) + 1) % cycle.length;
    onChangePriority(task.id, cycle[nextIdx]);
  };

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart?.(e, task.id)}
      onDragOver={(e) => onDragOver?.(e, task.id)}
      onDragEnd={onDragEnd}
      className={`group relative flex items-start gap-2.5 p-3 rounded-xl border transition-all ${
        isDragging
          ? 'opacity-40 border-dashed border-blue-500 bg-blue-50/20 dark:bg-blue-950/20'
          : 'border-stone-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 hover:border-stone-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-xs'
      } ${task.completed ? 'opacity-60 bg-stone-50/50 dark:bg-slate-950/40' : ''}`}
    >
      {/* Drag Handle */}
      <button
        className="mt-0.5 text-stone-300 dark:text-slate-600 hover:text-stone-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing p-0.5 -ml-1 transition-colors"
        title="Drag to reorder"
        aria-label="Drag to reorder task"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* Completion Checkbox */}
      <button
        onClick={() => onToggleComplete(task)}
        className={`mt-0.5 w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
          task.completed
            ? 'bg-blue-600 border-blue-600 text-white'
            : 'border-stone-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 bg-transparent'
        }`}
        aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
      >
        {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
      </button>

      {/* Content Area */}
      <div className="flex-1 min-w-0 pr-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            onClick={() => onEdit(task)}
            className={`text-sm cursor-pointer select-text break-words ${
              task.completed
                ? 'line-through text-stone-400 dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100 font-medium hover:text-blue-600 dark:hover:text-blue-400'
            }`}
          >
            {task.title}
          </span>
        </div>

        {/* Notes preview if present */}
        {task.notes && (
          <p
            onClick={() => onEdit(task)}
            className="mt-1 text-xs text-stone-500 dark:text-slate-400 line-clamp-1 cursor-pointer"
          >
            {task.notes}
          </p>
        )}

        {/* Unboxed Metadata Line (Zero-pill discipline) */}
        <div className="mt-1.5 flex items-center flex-wrap gap-x-2 gap-y-1 text-[11px] text-stone-500 dark:text-slate-400">
          {/* Priority selector button */}
          <button
            onClick={cyclePriority}
            className={`font-mono text-[10px] px-1 py-0.2 rounded ${currentPriority.bgClass} ${currentPriority.textClass} hover:opacity-80 transition-opacity cursor-pointer`}
            title="Click to cycle priority level"
          >
            {currentPriority.label}
          </button>

          {/* Due date */}
          {formattedDue && (
            <>
              <span aria-hidden="true" className="text-stone-300 dark:text-slate-600">·</span>
              <span className={`flex items-center gap-1 ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}`}>
                <Calendar className="w-3 h-3 shrink-0" />
                <span>{formattedDue}</span>
                {isOverdue && <span className="text-[10px] uppercase font-bold">(Overdue)</span>}
              </span>
            </>
          )}

          {/* Recurrence Indicator */}
          {recurrenceLabel && (
            <>
              <span aria-hidden="true" className="text-stone-300 dark:text-slate-600">·</span>
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                <Repeat className="w-3 h-3 shrink-0" />
                <span>{recurrenceLabel}</span>
              </span>
            </>
          )}

          {/* Reminder Indicator */}
          {task.reminder?.enabled && (
            <>
              <span aria-hidden="true" className="text-stone-300 dark:text-slate-600">·</span>
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Bell className="w-3 h-3 shrink-0" />
                <span>
                  {task.reminder.offsetMinutes === 0
                    ? 'At due time'
                    : `${task.reminder.offsetMinutes}m before`}
                </span>
              </span>
            </>
          )}

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <>
              <span aria-hidden="true" className="text-stone-300 dark:text-slate-600">·</span>
              <span className="text-stone-400 dark:text-slate-500">
                {task.tags.join(', ')}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Row Actions (Hover / Focus visible) */}
      <div className="flex items-center gap-1 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={() => onEdit(task)}
          className="p-1.5 rounded-md text-stone-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Edit Task"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onDelete(task.id)}
          className="p-1.5 rounded-md text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Delete Task"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
