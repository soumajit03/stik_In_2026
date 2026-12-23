import type {
  ActivityItem,
  TaskRecord,
  WeeklyProductivityPoint,
} from '@/features/dashboard/types/dashboard'
import { addCalendarDays } from '@/services/taskSelectors'

/**
 * Builds relative sample tasks anchored to `referenceDate` so statuses
 * (completed / pending / overdue) and due labels stay accurate every day.
 * Replace this seed source with Spring Boot REST API responses in later sprints.
 */
export function createMockTasks(referenceDate: Date = new Date()): readonly TaskRecord[] {
  const day = (offset: number) => addCalendarDays(referenceDate, offset)

  return [
    {
      id: 'task-01',
      title: 'Finish Sprint 1 dashboard overview',
      category: 'Development',
      priority: 'high',
      tags: ['Focus', 'Urgent'],
      dueDate: day(0),
      dueTime: '2:00 PM',
      isCompleted: false,
      isTodayFocus: true,
    },
    {
      id: 'task-02',
      title: 'Review weekly study notes',
      category: 'Study',
      priority: 'medium',
      tags: ['Review'],
      dueDate: day(0),
      dueTime: '5:30 PM',
      isCompleted: false,
      isTodayFocus: true,
    },
    {
      id: 'task-03',
      title: 'Prepare Sprint 2 API outline',
      category: 'Planning',
      priority: 'high',
      dueDate: day(-1),
      dueTime: '6:00 PM',
      isCompleted: false,
      isTodayFocus: true,
    },
    {
      id: 'task-04',
      title: 'Clean up workspace checklist',
      category: 'Personal',
      priority: 'low',
      tags: ['Quick Win'],
      dueDate: day(0),
      dueTime: '9:30 AM',
      isCompleted: true,
      completedAt: day(0),
      isTodayFocus: true,
    },
    {
      id: 'task-05',
      title: 'Submit UI design feedback',
      category: 'Design',
      priority: 'medium',
      dueDate: day(1),
      isCompleted: false,
    },
    {
      id: 'task-06',
      title: 'Outline authentication flow notes',
      category: 'Backend',
      priority: 'high',
      tags: ['Deep Work'],
      dueDate: day(-2),
      isCompleted: false,
    },
    {
      id: 'task-07',
      title: 'Schedule weekly planning session',
      category: 'Planning',
      priority: 'low',
      dueDate: day(3),
      isCompleted: false,
    },
    {
      id: 'task-08',
      title: 'Verify light and dark theme tokens',
      category: 'Design',
      priority: 'medium',
      dueDate: day(-1),
      isCompleted: true,
      completedAt: day(-1),
    },
    {
      id: 'task-09',
      title: 'Set up ESLint and Prettier rules',
      category: 'Development',
      priority: 'medium',
      dueDate: day(-2),
      isCompleted: true,
      completedAt: day(-2),
    },
    {
      id: 'task-10',
      title: 'Configure React Router structure',
      category: 'Development',
      priority: 'high',
      dueDate: day(-2),
      isCompleted: true,
      completedAt: day(-2),
    },
    {
      id: 'task-11',
      title: 'Create project README summary',
      category: 'Documentation',
      priority: 'low',
      dueDate: day(-3),
      isCompleted: true,
      completedAt: day(-3),
    },
    {
      id: 'task-12',
      title: 'Audit initial repository structure',
      category: 'Setup',
      priority: 'medium',
      dueDate: day(-4),
      isCompleted: true,
      completedAt: day(-4),
    },
  ]
}

export const MOCK_TASKS: readonly TaskRecord[] = createMockTasks()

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
