import React, { useState } from 'react';
import { Plus, Search, Filter, ArrowUpDown, CheckCircle2 } from 'lucide-react';
import { Task, Priority } from '../types';
import { TaskItem } from './TaskItem';

interface TaskListProps {
  tasks: Task[];
  onToggleComplete: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onChangePriority: (taskId: string, priority: Priority) => void;
  onReorderTasks: (reorderedTasks: Task[]) => void;
  onQuickAddTask: (title: string, priority: Priority) => void;
  title: string;
  description: string;
}

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  onChangePriority,
  onReorderTasks,
  onQuickAddTask,
  title,
  description,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('p2');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask(quickTitle.trim(), quickPriority);
    setQuickTitle('');
  };

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!draggedId || draggedId === targetId) return;

    const sourceIndex = tasks.findIndex((t) => t.id === draggedId);
    const targetIndex = tasks.findIndex((t) => t.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const newTasks = [...tasks];
    const [moved] = newTasks.splice(sourceIndex, 1);
    newTasks.splice(targetIndex, 0, moved);

    // Update order indices
    const updated = newTasks.map((t, idx) => ({ ...t, order: idx }));
    onReorderTasks(updated);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      (t.notes && t.notes.toLowerCase().includes(q)) ||
      (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)))
    );
  });

  const pendingTasks = filteredTasks.filter((t) => !t.completed);
  const completedTasks = filteredTasks.filter((t) => t.completed);

  return (
    <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
      {/* View Header with Title, Description, and Live Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-stone-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        {/* Live Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search tasks, notes, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Quick Add Bar */}
      <form
        onSubmit={handleQuickSubmit}
        className="flex items-center gap-2 p-1.5 bg-white dark:bg-slate-900 rounded-xl border border-stone-200 dark:border-slate-800 shadow-2xs focus-within:border-blue-500/60 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all"
      >
        <div className="pl-2">
          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as Priority)}
            className="text-xs font-mono font-medium rounded px-1.5 py-1 bg-stone-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-none focus:outline-none cursor-pointer"
            title="Task Priority"
          >
            <option value="p1">P1 Urgent</option>
            <option value="p2">P2 High</option>
            <option value="p3">P3 Normal</option>
            <option value="p4">P4 Low</option>
          </select>
        </div>

        <input
          type="text"
          placeholder="Add a task for today... (Press Enter to save)"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          className="flex-1 px-2 py-1.5 text-xs bg-transparent focus:outline-none text-slate-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500"
        />

        <button
          type="submit"
          disabled={!quickTitle.trim()}
          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          Add Task
        </button>
      </form>

      {/* Tasks List */}
      <div className="space-y-4">
        {pendingTasks.length === 0 && completedTasks.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-stone-200 dark:border-slate-800">
            <CheckCircle2 className="w-8 h-8 mx-auto text-stone-300 dark:text-slate-600 mb-2" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {searchQuery ? 'No matching tasks' : 'Zero pending tasks'}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 max-w-sm mx-auto">
              {searchQuery
                ? 'Try adjusting your search terms or filters.'
                : 'All clear! Add a new task or enjoy your focus time.'}
            </p>
          </div>
        ) : (
          <>
            {/* Pending Tasks */}
            {pendingTasks.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400 px-1 font-medium">
                  <span>Pending ({pendingTasks.length})</span>
                  <span className="text-[11px] text-stone-400 flex items-center gap-1">
                    <ArrowUpDown className="w-3 h-3" /> Drag to reorder
                  </span>
                </div>
                <div className="space-y-1.5">
                  {pendingTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggleComplete={onToggleComplete}
                      onEdit={onEditTask}
                      onDelete={onDeleteTask}
                      onChangePriority={onChangePriority}
                      isDragging={draggedId === task.id}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Completed Tasks Accordion */}
            {completedTasks.length > 0 && (
              <div className="pt-4 border-t border-stone-200 dark:border-slate-800 space-y-2">
                <div className="text-xs text-stone-500 dark:text-slate-400 px-1 font-medium">
                  Completed Archive ({completedTasks.length})
                </div>
                <div className="space-y-1.5 opacity-80">
                  {completedTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggleComplete={onToggleComplete}
                      onEdit={onEditTask}
                      onDelete={onDeleteTask}
                      onChangePriority={onChangePriority}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
