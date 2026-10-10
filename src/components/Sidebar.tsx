import React, { useRef } from 'react';
import {
  Inbox,
  Calendar,
  Clock,
  Grid2X2,
  CheckCircle2,
  Download,
  Upload,
  Lock,
  Layers,
  Sparkles,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { ViewMode, Priority } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  selectedPriority: Priority | 'all';
  onPriorityFilter: (priority: Priority | 'all') => void;
  counts: {
    all: number;
    today: number;
    upcoming: number;
    matrix: number;
    completed: number;
    p1: number;
    p2: number;
    p3: number;
    p4: number;
  };
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onOpenSyncModal: () => void;
  onToggleWidget: () => void;
  isWidgetOpen: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onViewChange,
  selectedPriority,
  onPriorityFilter,
  counts,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onOpenSyncModal,
  onToggleWidget,
  isWidgetOpen,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mainViews: { id: ViewMode; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'all', label: 'All Tasks', icon: <Inbox className="w-4 h-4" />, count: counts.all },
    { id: 'today', label: 'Today', icon: <Calendar className="w-4 h-4" />, count: counts.today },
    { id: 'upcoming', label: 'Upcoming', icon: <Clock className="w-4 h-4" />, count: counts.upcoming },
    { id: 'matrix', label: 'Priority Matrix', icon: <Grid2X2 className="w-4 h-4" />, count: counts.matrix },
    { id: 'insights', label: 'Productivity Insights', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'completed', label: 'Archive & Done', icon: <CheckCircle2 className="w-4 h-4" />, count: counts.completed },
  ];

  const priorities: { id: Priority | 'all'; label: string; count: number; colorClass: string }[] = [
    { id: 'all', label: 'All Priorities', count: counts.all, colorClass: 'text-stone-400' },
    { id: 'p1', label: 'P1 · Urgent', count: counts.p1, colorClass: 'text-rose-600 dark:text-rose-400 font-semibold' },
    { id: 'p2', label: 'P2 · High', count: counts.p2, colorClass: 'text-amber-600 dark:text-amber-400 font-semibold' },
    { id: 'p3', label: 'P3 · Normal', count: counts.p3, colorClass: 'text-blue-600 dark:text-blue-400 font-semibold' },
    { id: 'p4', label: 'P4 · Low', count: counts.p4, colorClass: 'text-stone-500 font-semibold' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
      e.target.value = '';
    }
  };

  return (
    <aside className="w-64 shrink-0 flex flex-col justify-between border-r border-stone-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 p-4 select-none">
      <div className="space-y-6">
        {/* Navigation Section */}
        <div>
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider uppercase text-stone-400 dark:text-slate-500">
            Workspaces
          </div>
          <div className="space-y-0.5">
            {mainViews.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-200/70 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={active ? 'text-blue-600 dark:text-blue-400' : 'text-stone-400 dark:text-slate-500'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-slate-500">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority Filter Section */}
        <div>
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider uppercase text-stone-400 dark:text-slate-500">
            Priorities
          </div>
          <div className="space-y-0.5">
            {priorities.map((p) => {
              const active = selectedPriority === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => onPriorityFilter(p.id)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-200/70 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span className={p.colorClass}>{p.label}</span>
                  <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-slate-500">
                    {p.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus Widget Toggle */}
        <div className="pt-2">
          <button
            onClick={onToggleWidget}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              isWidgetOpen
                ? 'border-blue-500/50 bg-blue-50/50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900'
                : 'border-stone-200 dark:border-slate-800 text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span>Quick Focus Widget</span>
            </div>
            <span className="text-[10px] font-mono uppercase text-stone-400">
              {isWidgetOpen ? 'Active' : 'Open'}
            </span>
          </button>
        </div>
      </div>

      {/* Footer Area: Vault Security & Data Actions */}
      <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-slate-800">
        {/* Device Sync & Encryption Card */}
        <button
          onClick={onOpenSyncModal}
          className="w-full text-left p-2.5 rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-900/50 hover:bg-stone-100 dark:hover:bg-slate-900 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-2 text-stone-800 dark:text-slate-200 text-xs font-medium">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">AES-256 Encrypted</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-slate-400">
            <Smartphone className="w-3 h-3 text-stone-400" />
            <span>Cross-device sync ready</span>
          </div>
        </button>

        {/* Data Tools: CSV Export & JSON Backup */}
        <div className="space-y-1">
          <button
            onClick={onExportCSV}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export to CSV</span>
          </button>

          <button
            onClick={onExportJSON}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Backup JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </aside>
  );
};
