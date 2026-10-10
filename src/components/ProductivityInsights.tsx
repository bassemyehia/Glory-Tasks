import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Clock,
  CheckCircle,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { Task } from '../types';
import { computeProductivityInsights, logFocusSession } from '../services/focus';

interface ProductivityInsightsProps {
  tasks: Task[];
  isDarkMode: boolean;
  onRefreshData?: () => void;
}

export const ProductivityInsights: React.FC<ProductivityInsightsProps> = ({
  tasks,
  isDarkMode,
}) => {
  const [, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'both' | 'tasks' | 'focus'>('both');
  const [logSuccessMessage, setLogSuccessMessage] = useState<string | null>(null);

  const insights = computeProductivityInsights(tasks);

  // Quick log focus session handler
  const handleQuickLog = (minutes: number) => {
    logFocusSession(minutes);
    setRefreshKey((prev) => prev + 1);
    setLogSuccessMessage(`+${minutes}m focus time recorded for today`);
    setTimeout(() => setLogSuccessMessage(null), 3000);
  };

  const gridColor = isDarkMode ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)';
  const textColor = isDarkMode ? '#94A3B8' : '#64748B';
  const tooltipBg = isDarkMode ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDarkMode ? '#1E293B' : '#E2E8F0';

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-stone-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Productivity Insights</span>
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
            Real-time analytics on task velocity and deep work focus time over the last 7 days.
          </p>
        </div>

        {/* View Switcher Controls */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-900 rounded-lg border border-stone-200 dark:border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('both')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'both'
                ? 'bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-2xs font-semibold'
                : 'text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            All Metrics
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'tasks'
                ? 'bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-2xs font-semibold'
                : 'text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Task Velocity
          </button>
          <button
            onClick={() => setActiveTab('focus')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'focus'
                ? 'bg-white text-slate-900 dark:bg-slate-800 dark:text-white shadow-2xs font-semibold'
                : 'text-stone-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Daily Focus Time
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 dark:text-slate-400">7-Day Completed Tasks</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {insights.totalCompleted7d}
          </div>
          <div className="mt-1 text-[11px] text-stone-400 dark:text-slate-500">
            Peak output: <span className="font-semibold text-slate-700 dark:text-slate-300">{insights.peakDayLabel}</span> ({insights.peakDayCompleted} done)
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 dark:text-slate-400">Total Focus Time</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {insights.totalFocusHours7d} <span className="text-sm font-sans font-normal text-stone-500">hrs</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400 dark:text-slate-500">
            Across {insights.days.length} days of deep work
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 dark:text-slate-400">Daily Average Focus</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {insights.avgDailyFocusMinutes} <span className="text-sm font-sans font-normal text-stone-500">min/day</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400 dark:text-slate-500">
            Target: 90 min/day deep work
          </div>
        </div>

        {/* Metric 4 */}
        <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 dark:text-slate-400">Focus Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {insights.currentStreakDays} <span className="text-sm font-sans font-normal text-stone-500">days</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400 dark:text-slate-500">
            Consistent active momentum
          </div>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Task Completion Trends Over the Last 7 Days */}
        {(activeTab === 'both' || activeTab === 'tasks') && (
          <div className={`p-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col ${
            activeTab === 'tasks' ? 'lg:col-span-2' : ''
          }`}>
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-slate-800/80">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Task Completion Trends (Last 7 Days)
                </h2>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Number of tasks resolved and checked off per calendar day
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {insights.totalCompleted7d} total
              </div>
            </div>

            <div className="pt-4 h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: textColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: textColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div
                            style={{
                              backgroundColor: tooltipBg,
                              borderColor: tooltipBorder,
                            }}
                            className="p-3 rounded-xl border shadow-lg text-xs space-y-1 font-sans"
                          >
                            <div className="font-semibold text-slate-900 dark:text-white pb-1 border-b border-stone-200 dark:border-slate-800">
                              {data.dayLabel} · {data.fullDate}
                            </div>
                            <div className="flex items-center justify-between gap-4 text-emerald-600 dark:text-emerald-400 font-medium">
                              <span>Completed Tasks:</span>
                              <span className="font-mono font-bold">{data.completedTasks}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-stone-500 dark:text-slate-400 text-[11px]">
                              <span>Focus Duration:</span>
                              <span className="font-mono">{data.focusMinutes} min ({data.focusHours}h)</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="completedTasks"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Chart 2: Daily Focus Time Visualization */}
        {(activeTab === 'both' || activeTab === 'focus') && (
          <div className={`p-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col ${
            activeTab === 'focus' ? 'lg:col-span-2' : ''
          }`}>
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-slate-800/80">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Daily Focus Time (Hours)
                </h2>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Total deep work hours logged over the last 7 days
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                {insights.totalFocusHours7d} hrs total
              </div>
            </div>

            <div className="pt-4 h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={insights.days} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: textColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: textColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div
                            style={{
                              backgroundColor: tooltipBg,
                              borderColor: tooltipBorder,
                            }}
                            className="p-3 rounded-xl border shadow-lg text-xs space-y-1 font-sans"
                          >
                            <div className="font-semibold text-slate-900 dark:text-white pb-1 border-b border-stone-200 dark:border-slate-800">
                              {data.dayLabel} · {data.fullDate}
                            </div>
                            <div className="flex items-center justify-between gap-4 text-blue-600 dark:text-blue-400 font-medium">
                              <span>Focus Duration:</span>
                              <span className="font-mono font-bold">{data.focusHours} hrs ({data.focusMinutes} min)</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-stone-500 dark:text-slate-400 text-[11px]">
                              <span>Completed Tasks:</span>
                              <span className="font-mono">{data.completedTasks}</span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="focusHours"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#focusGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Secondary Row: Priority Distribution & Quick Focus Logger */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Breakdown Donut */}
        <div className="p-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col lg:col-span-1">
          <div className="pb-3 border-b border-stone-100 dark:border-slate-800/80">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Priority Work Breakdown
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              Distribution of priority levels across your workflow
            </p>
          </div>

          <div className="h-52 w-full flex items-center justify-center pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={insights.priorityDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {insights.priorityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => (
                    <span className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interactive Focus Session Logger */}
        <div className="p-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between lg:col-span-2">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Quick Focus Time Logger
                </h3>
              </div>
              <span className="text-[11px] text-stone-400 dark:text-slate-500 font-mono">
                Log completed work blocks
              </span>
            </div>

            <p className="text-xs text-stone-500 dark:text-slate-400 mt-3 leading-relaxed">
              Record completed Pomodoro focus sprints or custom deep work blocks. Logging immediately updates your 7-day focus chart and streak metrics.
            </p>

            {logSuccessMessage && (
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-300 animate-in fade-in duration-200">
                {logSuccessMessage}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: '+15m Sprint', minutes: 15 },
                { label: '+25m Pomodoro', minutes: 25 },
                { label: '+45m Deep Work', minutes: 45 },
                { label: '+60m Mastery', minutes: 60 },
              ].map((btn) => (
                <button
                  key={btn.minutes}
                  onClick={() => handleQuickLog(btn.minutes)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-stone-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 bg-stone-50/50 dark:bg-slate-800/50 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-[0.98]"
                >
                  <Play className="w-3 h-3 text-blue-500 fill-blue-500" />
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-stone-400 dark:text-slate-500">
            <span>Synced automatically across all paired devices</span>
            <span className="font-mono">7-Day Rolling Window</span>
          </div>
        </div>
      </div>
    </div>
  );
};
