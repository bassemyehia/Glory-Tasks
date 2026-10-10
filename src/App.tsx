/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Task, ViewMode, Priority, NotificationAlert } from './types';
import {
  getAllTasks,
  saveTask,
  saveAllTasks,
  deleteTask as dbDeleteTask,
  getInitialSeedTasks,
} from './services/db';
import {
  initializeVault,
  pushEncryptedTasks,
  pullEncryptedTasks,
  connectExistingVault,
  ActiveVault,
} from './services/sync';
import {
  checkPendingTaskReminders,
  playChimeSound,
  showSystemNotification,
} from './services/notifications';
import { processTaskRecurrenceOnComplete } from './services/recurrence';
import { exportTasksToCSV, exportTasksToJSON, parseTasksFromJSON } from './services/export';

// Components
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { TaskList } from './components/TaskList';
import { PriorityMatrix } from './components/PriorityMatrix';
import { TaskModal } from './components/TaskModal';
import { QuickWidget } from './components/QuickWidget';
import { SyncModal } from './components/SyncModal';
import { ToastNotification } from './components/ToastNotification';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProductivityInsights } from './components/ProductivityInsights';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentView, setCurrentView] = useState<ViewMode>('all');
  const [selectedPriority, setSelectedPriority] = useState<Priority | 'all'>('all');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('auratask_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Modal states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);

  // Sync state
  const [activeVault, setActiveVault] = useState<ActiveVault | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // In-app Alert Toast
  const [activeAlert, setActiveAlert] = useState<NotificationAlert | null>(null);

  // Push debounce ref
  const pushTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Apply dark mode class to html document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('auratask_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('auratask_theme', 'light');
    }
  }, [isDarkMode]);

  // Initial Data & Vault Loading
  useEffect(() => {
    async function loadData() {
      // 1. Load local tasks
      const localTasks = await getAllTasks();
      if (localTasks.length === 0) {
        const seed = getInitialSeedTasks();
        await saveAllTasks(seed);
        setTasks(seed);
      } else {
        setTasks(localTasks);
      }

      // 2. Initialize encrypted vault & attempt cloud sync
      try {
        const vault = await initializeVault();
        setActiveVault(vault);

        if (navigator.onLine) {
          setIsSyncing(true);
          const pullResult = await pullEncryptedTasks(vault);
          setIsSyncing(false);
          if (pullResult.success && pullResult.tasks && pullResult.updated) {
            setTasks(pullResult.tasks);
            setLastSyncedAt(new Date().toISOString());
          }
        }
      } catch (err) {
        console.warn('Vault sync initialization:', err);
      }
    }

    loadData();
  }, []);

  // Sync tasks to cloud whenever tasks state updates (debounced)
  const triggerPushSync = useCallback(
    (updatedTasks: Task[]) => {
      if (!activeVault || !navigator.onLine) return;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);

      pushTimerRef.current = setTimeout(async () => {
        try {
          setIsSyncing(true);
          const res = await pushEncryptedTasks(activeVault, updatedTasks);
          setIsSyncing(false);
          if (res.success) {
            setLastSyncedAt(new Date().toISOString());
          }
        } catch {
          setIsSyncing(false);
        }
      }, 1200);
    },
    [activeVault]
  );

  // Background reminder checker interval (every 15 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      if (tasks.length === 0) return;

      const { triggeredAlerts, updatedTasks } = checkPendingTaskReminders(tasks);
      if (triggeredAlerts.length > 0) {
        const firstAlert = triggeredAlerts[0];
        setActiveAlert(firstAlert);
        playChimeSound();
        showSystemNotification(
          `GloryTasks Reminder: ${firstAlert.taskTitle}`,
          firstAlert.dueText
        );
        setTasks(updatedTasks);
        saveAllTasks(updatedTasks);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [tasks]);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setEditingTask(null);
        setIsTaskModalOpen(true);
      } else if (e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setIsWidgetOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsTaskModalOpen(false);
        setIsSyncModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Task Mutations
  const handleToggleComplete = async (task: Task) => {
    let updatedTask: Task;

    if (!task.completed) {
      // Completing the task: Process recurrence if applicable
      updatedTask = processTaskRecurrenceOnComplete(task);
    } else {
      // Un-completing
      updatedTask = {
        ...task,
        completed: false,
        completedAt: undefined,
        updatedAt: new Date().toISOString(),
      };
    }

    const nextTasks = tasks.map((t) => (t.id === task.id ? updatedTask : t));
    setTasks(nextTasks);
    await saveTask(updatedTask);
    triggerPushSync(nextTasks);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    let nextTasks: Task[];

    if (taskData.id) {
      // Edit existing
      const updated = taskData as Task;
      nextTasks = tasks.map((t) => (t.id === updated.id ? updated : t));
      await saveTask(updated);
    } else {
      // Create new
      const newTask: Task = {
        id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: taskData.title || 'Untitled Task',
        notes: taskData.notes,
        priority: taskData.priority || 'p3',
        completed: false,
        dueDate: taskData.dueDate,
        dueTime: taskData.dueTime,
        order: tasks.length,
        recurrence: taskData.recurrence,
        reminder: taskData.reminder,
        tags: taskData.tags,
        listId: 'inbox',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      nextTasks = [newTask, ...tasks];
      await saveTask(newTask);
    }

    setTasks(nextTasks);
    triggerPushSync(nextTasks);
  };

  const handleQuickAdd = async (title: string, priority: Priority) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title,
      priority,
      completed: false,
      dueDate: todayStr,
      dueTime: '12:00',
      order: 0,
      listId: 'inbox',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = [newTask, ...tasks.map((t) => ({ ...t, order: t.order + 1 }))];
    setTasks(nextTasks);
    await saveTask(newTask);
    triggerPushSync(nextTasks);
  };

  const handleDeleteTask = async (taskId: string) => {
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);
    await dbDeleteTask(taskId);
    triggerPushSync(nextTasks);
  };

  const handleChangePriority = async (taskId: string, priority: Priority) => {
    const nextTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, priority, updatedAt: new Date().toISOString() } : t
    );
    setTasks(nextTasks);
    const updated = nextTasks.find((t) => t.id === taskId);
    if (updated) await saveTask(updated);
    triggerPushSync(nextTasks);
  };

  const handleReorderTasks = async (reordered: Task[]) => {
    setTasks(reordered);
    await saveAllTasks(reordered);
    triggerPushSync(reordered);
  };

  const handleManualSync = async () => {
    if (!activeVault) return;
    setIsSyncing(true);
    const pullResult = await pullEncryptedTasks(activeVault);
    if (pullResult.success && pullResult.tasks && pullResult.updated) {
      setTasks(pullResult.tasks);
    } else {
      await pushEncryptedTasks(activeVault, tasks);
    }
    setLastSyncedAt(new Date().toISOString());
    setIsSyncing(false);
  };

  const handleConnectVault = async (vaultId: string, passkey: string) => {
    const res = await connectExistingVault(vaultId, passkey);
    if (res.success && res.tasks) {
      setTasks(res.tasks);
      const vault = await initializeVault();
      setActiveVault(vault);
      setLastSyncedAt(new Date().toISOString());
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  // Toast alert actions
  const handleToastComplete = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) handleToggleComplete(task);
    setActiveAlert(null);
  };

  const handleToastSnooze = (taskId: string, minutes: number) => {
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    const nextTasks = tasks.map((t) => {
      if (t.id === taskId && t.reminder) {
        return {
          ...t,
          reminder: {
            ...t.reminder,
            offsetMinutes: -1,
            customDateTime: snoozeUntil,
            notified: false,
          },
        };
      }
      return t;
    });
    setTasks(nextTasks);
    saveAllTasks(nextTasks);
    setActiveAlert(null);
  };

  // Data import / export handlers
  const handleExportCSV = () => exportTasksToCSV(tasks);
  const handleExportJSON = () => exportTasksToJSON(tasks);
  const handleImportJSON = async (file: File) => {
    try {
      const imported = await parseTasksFromJSON(file);
      await saveAllTasks(imported);
      setTasks(imported);
      triggerPushSync(imported);
    } catch (err) {
      alert(`Import failed: ${err instanceof Error ? err.message : 'Invalid file'}`);
    }
  };

  // Filter Tasks based on currentView and selectedPriority
  const todayDateStr = new Date().toISOString().split('T')[0];

  const viewFilteredTasks = tasks.filter((t) => {
    // Priority filter
    if (selectedPriority !== 'all' && t.priority !== selectedPriority) {
      return false;
    }

    // View filter
    switch (currentView) {
      case 'today':
        return !t.completed && (t.dueDate === todayDateStr || !t.dueDate);
      case 'upcoming':
        return !t.completed && Boolean(t.dueDate && t.dueDate > todayDateStr);
      case 'completed':
        return t.completed;
      case 'all':
      default:
        return true;
    }
  });

  // Calculate View & Priority Counts
  const counts = {
    all: tasks.filter((t) => !t.completed).length,
    today: tasks.filter((t) => !t.completed && (t.dueDate === todayDateStr || !t.dueDate)).length,
    upcoming: tasks.filter((t) => !t.completed && Boolean(t.dueDate && t.dueDate > todayDateStr)).length,
    matrix: tasks.filter((t) => !t.completed).length,
    completed: tasks.filter((t) => t.completed).length,
    p1: tasks.filter((t) => !t.completed && t.priority === 'p1').length,
    p2: tasks.filter((t) => !t.completed && t.priority === 'p2').length,
    p3: tasks.filter((t) => !t.completed && t.priority === 'p3').length,
    p4: tasks.filter((t) => !t.completed && t.priority === 'p4').length,
  };

  const viewHeaders: Record<ViewMode, { title: string; description: string }> = {
    all: {
      title: selectedPriority === 'all' ? 'All Active Tasks' : `Tasks · Priority ${selectedPriority.toUpperCase()}`,
      description: 'Drag tasks to prioritize your schedule and check off items as you focus.',
    },
    today: {
      title: "Today's Focus Queue",
      description: 'Tasks scheduled for today. Complete high-priority items first.',
    },
    upcoming: {
      title: 'Upcoming Milestones',
      description: 'Tasks and recurring intervals scheduled for future dates.',
    },
    matrix: {
      title: 'Eisenhower Priority Matrix',
      description: 'Sort urgent versus important tasks to maximize your daily output.',
    },
    insights: {
      title: 'Productivity Insights',
      description: 'Visualize task completion trends over the last 7 days and daily focus time.',
    },
    completed: {
      title: 'Archived Completed Tasks',
      description: 'History of completed tasks and recurring iterations.',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* 3-Zone Header Contract */}
      <Header
        currentView={currentView}
        onViewChange={(v) => {
          setCurrentView(v);
          setSelectedPriority('all');
        }}
        onOpenNewTask={() => {
          setEditingTask(null);
          setIsTaskModalOpen(true);
        }}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        isSyncing={isSyncing}
        counts={counts}
      />

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Workspace Sidebar */}
        <Sidebar
          currentView={currentView}
          onViewChange={(v) => {
            setCurrentView(v);
            setSelectedPriority('all');
          }}
          selectedPriority={selectedPriority}
          onPriorityFilter={(p) => setSelectedPriority(p)}
          counts={counts}
          onExportCSV={handleExportCSV}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          onOpenSyncModal={() => setIsSyncModalOpen(true)}
          onToggleWidget={() => setIsWidgetOpen(!isWidgetOpen)}
          isWidgetOpen={isWidgetOpen}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto">
          {currentView === 'insights' ? (
            <ProductivityInsights
              tasks={tasks}
              isDarkMode={isDarkMode}
            />
          ) : currentView === 'matrix' ? (
            <PriorityMatrix
              tasks={tasks}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setIsTaskModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onChangePriority={handleChangePriority}
              onReorderTasks={handleReorderTasks}
            />
          ) : (
            <TaskList
              tasks={viewFilteredTasks}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setIsTaskModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onChangePriority={handleChangePriority}
              onReorderTasks={handleReorderTasks}
              onQuickAddTask={handleQuickAdd}
              title={viewHeaders[currentView].title}
              description={viewHeaders[currentView].description}
            />
          )}
        </main>
      </div>

      {/* Quick Access Floating Widget */}
      <QuickWidget
        isOpen={isWidgetOpen}
        onClose={() => setIsWidgetOpen(false)}
        tasks={tasks}
        onToggleComplete={handleToggleComplete}
        onQuickAdd={handleQuickAdd}
        onOpenTaskModal={() => {
          setEditingTask(null);
          setIsTaskModalOpen(true);
        }}
      />

      {/* Task Creation & Editing Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />

      {/* Encrypted Sync & Cross-Device Pairing Modal */}
      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        vault={activeVault}
        onConnectVault={handleConnectVault}
        onManualSync={handleManualSync}
        isSyncing={isSyncing}
        lastSyncedAt={lastSyncedAt}
      />

      {/* Toast Alert for Task Reminders */}
      <ToastNotification
        alert={activeAlert}
        onComplete={handleToastComplete}
        onSnooze={handleToastSnooze}
        onDismiss={() => setActiveAlert(null)}
      />

      {/* Offline Mode Indicator Banner */}
      <OfflineIndicator />
    </div>
  );
}
