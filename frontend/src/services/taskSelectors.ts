import type {
  DashboardStats,
  DashboardTask,
  ProductivitySummary,
  TaskPriority,
  TaskRecord,
  TaskStatus,
  WeeklyProductivityPoint,
} from '@/features/dashboard/types/dashboard'

const PRIORITY_RANK: Record<TaskPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  easy: 4,
}

const STATUS_RANK: Record<TaskStatus, number> = {
  overdue: 0,
  pending: 1,
  completed: 2,
  missed: 3,
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Returns local calendar date string (YYYY-MM-DD) without UTC offset drift.
 */
export function toLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns local 24-hour time string (HH:MM) without UTC offset drift.
 */
export function toLocalTime24(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

/**
 * Adds whole calendar days to a date and returns local YYYY-MM-DD.
 */
export function addCalendarDays(date: Date, days: number): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
  return toLocalIsoDate(copy)
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Validates that `value` is a real calendar date in YYYY-MM-DD format
 * (rejecting malformed strings and rollovers like 2026-02-30 or 2026-13-01).
 */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function parseLocalIsoDate(isoDate: string): Date | null {
  if (!isValidIsoDate(isoDate)) return null
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function diffInCalendarDays(dueDate: string | undefined, referenceDate: Date): number | null {
  if (!dueDate) return null
  const due = parseLocalIsoDate(dueDate)
  if (!due) return null
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  )
  return Math.round((due.getTime() - today.getTime()) / MS_PER_DAY)
}

export function formatRelativeDueLabel(
  dueDate: string | undefined,
  referenceDate: Date = new Date(),
): string {
  if (!dueDate) return 'No due date'
  const diff = diffInCalendarDays(dueDate, referenceDate)
  const due = parseLocalIsoDate(dueDate)
  if (diff === null || !due) return 'No due date'
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1 && diff <= 6) return `In ${diff} days`
  if (diff < -1 && diff >= -6) return `${Math.abs(diff)} days ago`
  return due.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Completed, missed, and tasks without valid due dates are never marked overdue.
 */
export function isTaskOverdue(task: TaskRecord, referenceDate: Date = new Date()): boolean {
  if (task.isCompleted || task.isMissed || !task.dueDate) return false
  const diff = diffInCalendarDays(task.dueDate, referenceDate)
  return diff !== null && diff < 0
}

export function getOverdueDays(task: TaskRecord, referenceDate: Date = new Date()): number {
  if (!isTaskOverdue(task, referenceDate) || !task.dueDate) return 0
  const diff = diffInCalendarDays(task.dueDate, referenceDate)
  return diff !== null && diff < 0 ? Math.abs(diff) : 0
}

export function resolveTaskStatus(task: TaskRecord, referenceDate: Date = new Date()): TaskStatus {
  if (task.isCompleted) return 'completed'
  if (task.isMissed) return 'missed'
  if (isTaskOverdue(task, referenceDate)) return 'overdue'
  return 'pending'
}

export function toDashboardTask(task: TaskRecord, referenceDate: Date = new Date()): DashboardTask {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    category: task.category,
    priority: task.priority,
    tags: task.tags,
    status: resolveTaskStatus(task, referenceDate),
    dueDate: task.dueDate,
    dueLabel: formatRelativeDueLabel(task.dueDate, referenceDate),
    dueTime: task.dueTime,
    isTodayFocus: task.isTodayFocus,
    isMissed: task.isMissed,
    recurrenceFrequency: task.recurrenceFrequency,
    recurrenceSeriesId: task.recurrenceSeriesId,
    recurrenceEnabled: task.recurrenceEnabled,
    overdueDays: getOverdueDays(task, referenceDate),
  }
}

/**
 * Computes mutually exclusive counts so total === completed + pending + overdue + missed.
 */
export function calculateDashboardStats(
  tasks: readonly TaskRecord[],
  referenceDate: Date = new Date(),
): DashboardStats {
  let completed = 0
  let pending = 0
  let overdue = 0
  let missed = 0

  for (const task of tasks) {
    const status = resolveTaskStatus(task, referenceDate)
    if (status === 'completed') completed += 1
    else if (status === 'missed') missed += 1
    else if (status === 'overdue') overdue += 1
    else pending += 1
  }

  return {
    total: tasks.length,
    completed,
    pending,
    overdue,
    missed,
  }
}

/**
 * Selects tasks strictly scheduled for today's local calendar date (excluding
 * tomorrow's, yesterday's/overdue, undated, and historical missed occurrences),
 * ordered pending -> completed, then critical -> high -> medium -> low -> easy.
 */
export function selectTodaysFocus(
  tasks: readonly TaskRecord[],
  referenceDate: Date = new Date(),
): DashboardTask[] {
  const todayIso = toLocalIsoDate(referenceDate)

  return tasks
    .filter((task) => !task.isMissed && isValidIsoDate(task.dueDate) && task.dueDate === todayIso)
    .map((task) => toDashboardTask(task, referenceDate))
    .sort((a, b) => {
      const statusDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status]
      if (statusDiff !== 0) return statusDiff
      const priorityDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      if (priorityDiff !== 0) return priorityDiff
      return (a.dueTime ?? '').localeCompare(b.dueTime ?? '')
    })
}

/**
 * Selects non-completed, non-missed tasks that have a valid due date and are overdue
 * or due within the next `windowDays` days, sorted chronologically then by priority.
 */
export function selectUpcomingDeadlines(
  tasks: readonly TaskRecord[],
  referenceDate: Date = new Date(),
  windowDays = 7,
): DashboardTask[] {
  return tasks
    .filter((task) => {
      if (task.isCompleted || task.isMissed || !task.dueDate) return false
      const diff = diffInCalendarDays(task.dueDate, referenceDate)
      return diff !== null && diff <= windowDays
    })
    .map((task) => toDashboardTask(task, referenceDate))
    .sort((a, b) => {
      const dateDiff = (a.dueDate ?? '9999-99-99').localeCompare(b.dueDate ?? '9999-99-99')
      if (dateDiff !== 0) return dateDiff
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    })
}

export function calculateProductivitySummary(
  weekly: readonly WeeklyProductivityPoint[],
): ProductivitySummary {
  if (weekly.length === 0) {
    return {
      weekly: [],
      total: 0,
      dailyAverage: '0.0',
      peakDay: null,
    }
  }

  const total = weekly.reduce((sum, point) => sum + point.completed, 0)
  const dailyAverage = (total / weekly.length).toFixed(1)
  const peakDay = weekly.reduce(
    (best, current) => (current.completed > best.completed ? current : best),
    weekly[0],
  )

  return {
    weekly,
    total,
    dailyAverage,
    peakDay,
  }
}
