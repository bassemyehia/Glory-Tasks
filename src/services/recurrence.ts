import { Task, RecurrenceConfig } from '../types';

function formatDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes the next scheduled due date for a recurring task.
 */
export function calculateNextDueDate(
  recurrence: RecurrenceConfig,
  currentDueDateStr?: string,
  referenceDate: Date = new Date()
): string {
  // If onCompletion is true, base the next date on referenceDate (e.g., today)
  // Otherwise, base on currentDueDate if valid, or referenceDate if not provided.
  let baseDate: Date;
  if (recurrence.onCompletion || !currentDueDateStr) {
    baseDate = new Date(referenceDate);
  } else {
    const parsed = new Date(currentDueDateStr);
    baseDate = isNaN(parsed.getTime()) ? new Date(referenceDate) : parsed;
  }

  const next = new Date(baseDate);

  switch (recurrence.frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;

    case 'weekdays': {
      // Monday-Friday only
      next.setDate(next.getDate() + 1);
      const day = next.getDay();
      if (day === 6) {
        // Saturday -> Monday (+2 days)
        next.setDate(next.getDate() + 2);
      } else if (day === 0) {
        // Sunday -> Monday (+1 day)
        next.setDate(next.getDate() + 1);
      }
      break;
    }

    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;

    case 'biweekly':
      next.setDate(next.getDate() + 14);
      break;

    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;

    case 'custom': {
      const days = recurrence.intervalDays && recurrence.intervalDays > 0 ? recurrence.intervalDays : 1;
      next.setDate(next.getDate() + days);
      break;
    }

    default:
      next.setDate(next.getDate() + 1);
  }

  return formatDate(next);
}

/**
 * Handle completing a recurring task:
 * If it has a recurrence rule, returns a clone scheduled for the next interval,
 * uncompleted, with reminder flags reset.
 */
export function processTaskRecurrenceOnComplete(task: Task): Task {
  if (!task.recurrence) {
    return {
      ...task,
      completed: true,
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  const nextDueDate = calculateNextDueDate(task.recurrence, task.dueDate, new Date());

  return {
    ...task,
    completed: false, // recycled for next iteration
    dueDate: nextDueDate,
    reminder: task.reminder
      ? {
          ...task.reminder,
          notified: false,
        }
      : undefined,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Formats recurrence frequency label for clean zero-pill text display
 */
export function getRecurrenceLabel(recurrence?: RecurrenceConfig): string | null {
  if (!recurrence) return null;
  switch (recurrence.frequency) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Mon–Fri';
    case 'weekly':
      return 'Every week';
    case 'biweekly':
      return 'Every 2 weeks';
    case 'monthly':
      return 'Every month';
    case 'custom':
      return `Every ${recurrence.intervalDays || 1} days`;
    default:
      return 'Recurring';
  }
}
