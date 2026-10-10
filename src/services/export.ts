import { Task } from '../types';

function escapeCSVField(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '""';
  const stringValue = String(value);
  // If field contains quotes, commas, or newlines, wrap in quotes and double existing quotes
  if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('\r')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return `"${stringValue}"`;
}

export function exportTasksToCSV(tasks: Task[]): void {
  const headers = [
    'ID',
    'Title',
    'Priority',
    'Status',
    'Due Date',
    'Due Time',
    'Recurrence',
    'Reminder Offsets',
    'Tags',
    'Notes',
    'Created At',
    'Completed At',
  ];

  const rows = tasks.map((t) => {
    const priorityLabel =
      t.priority === 'p1' ? 'P1 (Urgent)' :
      t.priority === 'p2' ? 'P2 (High)' :
      t.priority === 'p3' ? 'P3 (Medium)' : 'P4 (Low)';

    const recurrenceText = t.recurrence
      ? `${t.recurrence.frequency}${t.recurrence.onCompletion ? ' (on-complete)' : ''}`
      : 'None';

    const reminderText = t.reminder?.enabled
      ? `${t.reminder.offsetMinutes}m before`
      : 'None';

    const tagsText = (t.tags || []).join('; ');

    return [
      escapeCSVField(t.id),
      escapeCSVField(t.title),
      escapeCSVField(priorityLabel),
      escapeCSVField(t.completed ? 'Completed' : 'Pending'),
      escapeCSVField(t.dueDate || ''),
      escapeCSVField(t.dueTime || ''),
      escapeCSVField(recurrenceText),
      escapeCSVField(reminderText),
      escapeCSVField(tagsText),
      escapeCSVField(t.notes || ''),
      escapeCSVField(t.createdAt),
      escapeCSVField(t.completedAt || ''),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `glorytasks-export-${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTasksToJSON(tasks: Task[]): void {
  const data = {
    app: 'GloryTasks',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    taskCount: tasks.length,
    tasks,
  };

  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `glorytasks-backup-${dateStr}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function parseTasksFromJSON(file: File): Promise<Task[]> {
  const text = await file.text();
  const parsed = JSON.parse(text);

  const candidateList = Array.isArray(parsed) ? parsed : parsed.tasks;
  if (!Array.isArray(candidateList)) {
    throw new Error('Invalid JSON format: Expected tasks array');
  }

  // Validate tasks minimally
  return candidateList.map((item: Partial<Task>, index: number) => ({
    id: item.id || `task-${Date.now()}-${index}`,
    title: item.title || 'Untitled Task',
    notes: item.notes || '',
    priority: ['p1', 'p2', 'p3', 'p4'].includes(item.priority as string)
      ? (item.priority as Task['priority'])
      : 'p3',
    completed: Boolean(item.completed),
    completedAt: item.completedAt,
    dueDate: item.dueDate,
    dueTime: item.dueTime,
    order: typeof item.order === 'number' ? item.order : index,
    recurrence: item.recurrence,
    reminder: item.reminder,
    tags: Array.isArray(item.tags) ? item.tags : [],
    listId: item.listId || 'inbox',
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || new Date().toISOString(),
  }));
}
