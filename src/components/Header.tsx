import React from 'react';
import { Plus, Moon, Sun, ShieldCheck } from 'lucide-react';
import { ViewMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  onOpenNewTask: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSyncModal: () => void;
  isSyncing: boolean;
  counts: {
    all: number;
    today: number;
    upcoming: number;
    matrix: number;
    completed: number;
  };
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  onOpenNewTask,
  isDarkMode,
  onToggleDarkMode,
  onOpenSyncModal,
  isSyncing,
  counts,
}) => {
  const navItems: { id: ViewMode; label: string; count?: number }[] = [
    { id: 'all', label: 'All Tasks', count: counts.all },
    { id: 'today', label: 'Today', count: counts.today },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'matrix', label: 'Matrix', count: counts.matrix },
    { id: 'insights', label: 'Insights' },
    { id: 'completed', label: 'Archive', count: counts.completed },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 md:gap-8 px-4 md:px-8 py-3.5 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-stone-200 dark:border-slate-800 transition-colors">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            onViewChange('all');
          }}
          className="flex items-center gap-2.5 text-slate-900 dark:text-white font-semibold text-lg tracking-tight whitespace-nowrap cursor-pointer group"
        >
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs group-hover:bg-blue-500 transition-colors">
            <span className="font-mono text-xs font-bold">GT</span>
          </div>
          <span>GloryTasks</span>
        </a>
      </div>

      {/* Zone 2: Navigation Links (Single-line controls) */}
      <nav className="hidden lg:flex items-center gap-1 md:gap-2">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-stone-100 text-slate-950 dark:bg-slate-800 dark:text-white'
                  : 'text-stone-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-900/50'
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="text-[10px] font-mono tabular-nums text-stone-400 dark:text-slate-500">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary Action & Utilities */}
      <div className="flex items-center gap-2 shrink-0">
        {/* PWA Install */}
        <PWAInstallButton />

        {/* Encrypted Sync Status */}
        <button
          onClick={onOpenSyncModal}
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title="Encrypted Device Sync & Vault Settings"
        >
          <ShieldCheck className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline whitespace-nowrap">Encrypted Sync</span>
        </button>

        {/* Dark Mode Toggle */}
        <button
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-md text-stone-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Primary CTA: New Task */}
        <button
          onClick={onOpenNewTask}
          className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-medium shadow-xs hover:shadow transition-all whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Task</span>
          <span className="hidden xl:inline text-[10px] font-mono text-blue-200/80 bg-blue-700/60 px-1 py-0.2 rounded">
            N
          </span>
        </button>
      </div>
    </header>
  );
};
