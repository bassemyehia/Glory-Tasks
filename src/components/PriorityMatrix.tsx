import React, { useState } from 'react';
import { Task, Priority } from '../types';
import { TaskItem } from './TaskItem';
import { AlertCircle, Flame, CalendarClock, Compass, Coffee } from 'lucide-react';

interface PriorityMatrixProps {
  tasks: Task[];
  onToggleComplete: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onChangePriority: (taskId: string, priority: Priority) => void;
  onReorderTasks: (tasks: Task[]) => void;
}

export const PriorityMatrix: React.FC<PriorityMatrixProps> = ({
  tasks,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  onChangePriority,
  onReorderTasks,
}) => {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const quadrants: {
    priority: Priority;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    badgeColor: string;
    bgAccent: string;
    borderAccent: string;
  }[] = [
    {
      priority: 'p1',
      title: 'P1 · Urgent & Critical',
      subtitle: 'Immediate action required today',
      icon: <Flame className="w-4 h-4 text-rose-500" />,
      badgeColor: 'text-rose-600 dark:text-rose-400 bg-rose-500/10',
      bgAccent: 'bg-rose-50/20 dark:bg-rose-950/10',
      borderAccent: 'border-rose-200/60 dark:border-rose-900/40',
    },
    {
      priority: 'p2',
      title: 'P2 · High Impact',
      subtitle: 'Strategic long-term focus & deep work',
      icon: <Compass className="w-4 h-4 text-amber-500" />,
      badgeColor: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
      bgAccent: 'bg-amber-50/20 dark:bg-amber-950/10',
      borderAccent: 'border-amber-200/60 dark:border-amber-900/40',
    },
    {
      priority: 'p3',
      title: 'P3 · Normal & Routine',
      subtitle: 'Operational batch tasks & maintenance',
      icon: <CalendarClock className="w-4 h-4 text-blue-500" />,
      badgeColor: 'text-blue-600 dark:text-blue-400 bg-blue-500/10',
      bgAccent: 'bg-blue-50/20 dark:bg-blue-950/10',
      borderAccent: 'border-blue-200/60 dark:border-blue-900/40',
    },
    {
      priority: 'p4',
      title: 'P4 · Low / Backlog',
      subtitle: 'Trivial tasks or future ideas',
      icon: <Coffee className="w-4 h-4 text-stone-500" />,
      badgeColor: 'text-stone-600 dark:text-slate-400 bg-stone-500/10',
      bgAccent: 'bg-stone-50/30 dark:bg-slate-900/20',
      borderAccent: 'border-stone-200 dark:border-slate-800',
    },
  ];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedTaskId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleQuadrantDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleQuadrantDrop = (targetPriority: Priority) => {
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    if (task && task.priority !== targetPriority) {
      onChangePriority(draggedTaskId, targetPriority);
    }
    setDraggedTaskId(null);
  };

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
      {/* View Header */}
      <div className="pb-2 border-b border-stone-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Priority Matrix
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
            Drag and drop tasks between quadrants to instantly adjust priorities.
          </p>
        </div>
      </div>

      {/* 2x2 Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {quadrants.map((quad) => {
          const quadTasks = tasks.filter(
            (t) => t.priority === quad.priority && !t.completed
          );

          return (
            <div
              key={quad.priority}
              onDragOver={handleQuadrantDragOver}
              onDrop={() => handleQuadrantDrop(quad.priority)}
              className={`rounded-2xl border p-4.5 transition-colors flex flex-col min-h-[320px] ${quad.bgAccent} ${quad.borderAccent}`}
            >
              {/* Quadrant Header */}
              <div className="flex items-center justify-between pb-3 border-b border-stone-200/60 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                  {quad.icon}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {quad.title}
                  </span>
                </div>
                <span className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-full ${quad.badgeColor}`}>
                  {quadTasks.length} {quadTasks.length === 1 ? 'task' : 'tasks'}
                </span>
              </div>

              <p className="text-[11px] text-stone-500 dark:text-slate-400 pt-1.5 pb-3">
                {quad.subtitle}
              </p>

              {/* Quadrant Task List */}
              <div className="flex-1 space-y-2 overflow-y-auto">
                {quadTasks.length === 0 ? (
                  <div className="h-full min-h-[140px] flex items-center justify-center border border-dashed border-stone-200 dark:border-slate-800 rounded-xl p-4 text-center">
                    <p className="text-xs text-stone-400 dark:text-slate-500">
                      Drag tasks here or change priority
                    </p>
                  </div>
                ) : (
                  quadTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggleComplete={onToggleComplete}
                      onEdit={onEditTask}
                      onDelete={onDeleteTask}
                      onChangePriority={onChangePriority}
                      isDragging={draggedTaskId === task.id}
                      onDragStart={handleDragStart}
                      onDragEnd={() => setDraggedTaskId(null)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
