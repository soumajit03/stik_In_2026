export type TaskPriority = 'easy' | 'low' | 'medium' | 'high' | 'critical'

export type TaskStatus = 'completed' | 'missed' | 'overdue' | 'pending'

export type RecurrenceFrequency =
  'none' | 'daily' | 'weekly' | 'monthly' | 'bimonthly' | 'quarterly' | 'quadrimester' | 'yearly'

export const RECURRENCE_OPTIONS: ReadonlyArray<{ value: RecurrenceFrequency; label: string }> = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'bimonthly', label: 'Every 2 months' },
  { value: 'quarterly', label: 'Quarterly (every 3 months)' },
  { value: 'quadrimester', label: 'Quadrimester (every 4 months)' },
  { value: 'yearly', label: 'Yearly' },
] as const

export const PRIORITY_OPTIONS: ReadonlyArray<{ value: TaskPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
] as const

export const PRESET_TASK_TAGS = [
  'Focus',
  'Urgent',
  'Review',
  'Quick Win',
  'Deep Work',
  'Meeting',
] as const

/**
 * Built-in task categories. TaskRecord.category remains `string` so legacy
 * categories are preserved and future Settings-managed custom categories slot in cleanly.
 */
export const TASK_CATEGORIES = ['Personal', 'Study', 'Health', 'Work'] as const

export type TaskCategory = (typeof TASK_CATEGORIES)[number]

export const DEFAULT_TASK_CATEGORY: TaskCategory = TASK_CATEGORIES[0]

/**
 * Core task record representing persisted/API task shape.
 * Derived fields (status, dueLabel) are computed via selectors so counts stay consistent.
 */
export interface TaskRecord {
  id: string
  title: string
  description?: string
  category: string
  priority: TaskPriority
  /** Optional user-applied tags (case-insensitively deduplicated). */
  tags?: string[]
  /** Optional local ISO calendar date (YYYY-MM-DD). */
  dueDate?: string
  dueTime?: string
  isCompleted: boolean
  completedAt?: string
  /** Set when an expired Easy/Low/Medium recurring occurrence is marked Missed. */
  isMissed?: boolean
  missedAt?: string
  isTodayFocus?: boolean
  /** Recurrence configuration & series linkage. */
  recurrenceFrequency?: RecurrenceFrequency
  recurrenceSeriesId?: string
  /** Original scheduled anchor date (YYYY-MM-DD) used to clamp month-end dates without drift. */
  recurrenceAnchorDate?: string
  /** Scheduled local ISO date (YYYY-MM-DD) of this specific occurrence. */
  occurrenceDate?: string
  /** False once a recurring series has been stopped (history preserved). */
  recurrenceEnabled?: boolean
  /** ISO creation timestamp. */
  createdAt?: string
  /** ISO last-updated timestamp. */
  updatedAt?: string
}

export interface CreateTaskInput {
  title: string
  description?: string
  category: string
  priority: TaskPriority
  tags?: string[]
  dueDate?: string
  dueTime?: string
  isTodayFocus?: boolean
  recurrenceFrequency?: RecurrenceFrequency
}

export type EditScope = 'occurrence' | 'series'

export interface UpdateTaskInput {
  title?: string
  description?: string
  category?: string
  priority?: TaskPriority
  tags?: string[]
  dueDate?: string
  dueTime?: string
  isTodayFocus?: boolean
  isCompleted?: boolean
  recurrenceFrequency?: RecurrenceFrequency
}

/**
 * UI-ready task enriched with computed status and human-readable due label.
 */
export interface DashboardTask {
  id: string
  title: string
  description?: string
  category: string
  priority: TaskPriority
  tags?: string[]
  status: TaskStatus
  dueDate?: string
  dueLabel: string
  dueTime?: string
  isTodayFocus?: boolean
  isMissed?: boolean
  recurrenceFrequency?: RecurrenceFrequency
  recurrenceSeriesId?: string
  recurrenceEnabled?: boolean
  overdueDays?: number
}

export interface DashboardStats {
  total: number
  completed: number
  pending: number
  overdue: number
  missed: number
}

export interface DashboardOverview {
  stats: DashboardStats
  todaysFocus: readonly DashboardTask[]
  upcomingDeadlines: readonly DashboardTask[]
  attentionCount: number
}

export interface WeeklyProductivityPoint {
  day: string
  fullDay: string
  completed: number
}

export interface ProductivitySummary {
  weekly: readonly WeeklyProductivityPoint[]
  total: number
  dailyAverage: string
  peakDay: WeeklyProductivityPoint | null
}

export type ActivityType =
  | 'task_completed'
  | 'task_created'
  | 'task_updated'
  | 'task_deleted'
  | 'task_missed'
  | 'series_stopped'
  | 'note_created'
  | 'deadline_updated'

export interface ActivityItem {
  id: string
  type: ActivityType
  description: string
  timestamp: string
  /** Optional ISO timestamp for computing dynamic relative labels on newly recorded events. */
  createdAt?: string
}
