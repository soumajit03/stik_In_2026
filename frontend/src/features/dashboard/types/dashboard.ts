export type TaskPriority = 'high' | 'medium' | 'low'

export type TaskStatus = 'completed' | 'pending' | 'overdue'

export interface DashboardTask {
  id: string
  title: string
  category: string
  priority: TaskPriority
  status: TaskStatus
  dueLabel: string
  dueTime?: string
  isTodayFocus?: boolean
  isUpcomingDeadline?: boolean
}

export interface DashboardStats {
  total: number
  completed: number
  pending: number
  overdue: number
}

export interface WeeklyProductivityPoint {
  day: string
  fullDay: string
  completed: number
}

export type ActivityType = 'task_completed' | 'task_created' | 'note_created' | 'deadline_updated'

export interface ActivityItem {
  id: string
  type: ActivityType
  description: string
  timestamp: string
}
