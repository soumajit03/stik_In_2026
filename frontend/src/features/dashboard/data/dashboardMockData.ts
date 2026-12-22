import type {
  ActivityItem,
  DashboardStats,
  DashboardTask,
  WeeklyProductivityPoint,
} from '@/features/dashboard/types/dashboard'

/**
 * Centralized sample data for the Sprint 1 Dashboard skeleton.
 * Replace this module with real API calls in Sprint 2.
 */
export const MOCK_TASKS: readonly DashboardTask[] = [
  {
    id: 'task-01',
    title: 'Finish Sprint 1 dashboard overview',
    category: 'Development',
    priority: 'high',
    status: 'pending',
    dueLabel: 'Today',
    dueTime: '2:00 PM',
    isTodayFocus: true,
    isUpcomingDeadline: true,
  },
  {
    id: 'task-02',
    title: 'Review weekly study notes',
    category: 'Study',
    priority: 'medium',
    status: 'pending',
    dueLabel: 'Today',
    dueTime: '5:30 PM',
    isTodayFocus: true,
    isUpcomingDeadline: true,
  },
  {
    id: 'task-03',
    title: 'Prepare Sprint 2 API outline',
    category: 'Planning',
    priority: 'high',
    status: 'overdue',
    dueLabel: 'Yesterday',
    dueTime: '6:00 PM',
    isTodayFocus: true,
    isUpcomingDeadline: true,
  },
  {
    id: 'task-04',
    title: 'Clean up workspace checklist',
    category: 'Personal',
    priority: 'low',
    status: 'completed',
    dueLabel: 'Today',
    dueTime: '9:30 AM',
    isTodayFocus: true,
  },
  {
    id: 'task-05',
    title: 'Submit UI design feedback',
    category: 'Design',
    priority: 'medium',
    status: 'pending',
    dueLabel: 'Tomorrow',
    isUpcomingDeadline: true,
  },
  {
    id: 'task-06',
    title: 'Outline authentication flow notes',
    category: 'Backend',
    priority: 'high',
    status: 'overdue',
    dueLabel: '2 days ago',
    isUpcomingDeadline: true,
  },
  {
    id: 'task-07',
    title: 'Schedule weekly planning session',
    category: 'Planning',
    priority: 'low',
    status: 'pending',
    dueLabel: 'In 3 days',
    isUpcomingDeadline: true,
  },
  {
    id: 'task-08',
    title: 'Verify light and dark theme tokens',
    category: 'Design',
    priority: 'medium',
    status: 'completed',
    dueLabel: 'Yesterday',
  },
  {
    id: 'task-09',
    title: 'Set up ESLint and Prettier rules',
    category: 'Development',
    priority: 'medium',
    status: 'completed',
    dueLabel: '2 days ago',
  },
  {
    id: 'task-10',
    title: 'Configure React Router structure',
    category: 'Development',
    priority: 'high',
    status: 'completed',
    dueLabel: '2 days ago',
  },
  {
    id: 'task-11',
    title: 'Create project README summary',
    category: 'Documentation',
    priority: 'low',
    status: 'completed',
    dueLabel: '3 days ago',
  },
  {
    id: 'task-12',
    title: 'Audit initial repository structure',
    category: 'Setup',
    priority: 'medium',
    status: 'completed',
    dueLabel: '4 days ago',
  },
] as const

export function computeDashboardStats(tasks: readonly DashboardTask[]): DashboardStats {
  let completed = 0
  let pending = 0
  let overdue = 0

  for (const task of tasks) {
    if (task.status === 'completed') completed += 1
    else if (task.status === 'pending') pending += 1
    else overdue += 1
  }

  return {
    total: tasks.length,
    completed,
    pending,
    overdue,
  }
}

export const MOCK_WEEKLY_PRODUCTIVITY: readonly WeeklyProductivityPoint[] = [
  { day: 'Mon', fullDay: 'Monday', completed: 3 },
  { day: 'Tue', fullDay: 'Tuesday', completed: 5 },
  { day: 'Wed', fullDay: 'Wednesday', completed: 4 },
  { day: 'Thu', fullDay: 'Thursday', completed: 6 },
  { day: 'Fri', fullDay: 'Friday', completed: 4 },
  { day: 'Sat', fullDay: 'Saturday', completed: 2 },
  { day: 'Sun', fullDay: 'Sunday', completed: 3 },
] as const

export const MOCK_RECENT_ACTIVITY: readonly ActivityItem[] = [
  {
    id: 'act-01',
    type: 'task_completed',
    description: 'Completed "Clean up workspace checklist"',
    timestamp: '18 mins ago',
  },
  {
    id: 'act-02',
    type: 'note_created',
    description: 'Added sticky note "Sprint 2 backend endpoints"',
    timestamp: '1 hour ago',
  },
  {
    id: 'act-03',
    type: 'deadline_updated',
    description: 'Updated deadline for "Submit UI design feedback"',
    timestamp: '3 hours ago',
  },
  {
    id: 'act-04',
    type: 'task_created',
    description: 'Created task "Finish Sprint 1 dashboard overview"',
    timestamp: 'Yesterday',
  },
  {
    id: 'act-05',
    type: 'task_completed',
    description: 'Completed "Verify light and dark theme tokens"',
    timestamp: 'Yesterday',
  },
] as const

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning!'
  if (hour < 17) return 'Good afternoon!'
  return 'Good evening!'
}

export function formatCurrentDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}
