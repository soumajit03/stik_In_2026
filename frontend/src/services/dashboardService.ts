import { MOCK_WEEKLY_PRODUCTIVITY } from '@/features/dashboard/data/dashboardMockData'
import type {
  ActivityItem,
  DashboardOverview,
  ProductivitySummary,
  TaskRecord,
} from '@/features/dashboard/types/dashboard'
import {
  calculateDashboardStats,
  calculateProductivitySummary,
  selectTodaysFocus,
  selectUpcomingDeadlines,
} from '@/services/taskSelectors'
import {
  createTask,
  deleteTask,
  getRecentActivity as getStoredActivity,
  getTaskById,
  getTasks as getStoredTasks,
  toggleTaskCompletion,
  updateTask,
} from '@/services/taskService'

/**
 * API-ready dashboard facade delegating task/activity reads and mutations
 * to `taskService` so there is a single source of truth across views.
 */
export function getTasks(referenceDate: Date = new Date()): readonly TaskRecord[] {
  return getStoredTasks(referenceDate)
}

export function getDashboardOverview(
  tasks?: readonly TaskRecord[],
  referenceDate: Date = new Date(),
): DashboardOverview {
  const source = tasks ?? getStoredTasks(referenceDate)
  const stats = calculateDashboardStats(source, referenceDate)
  const todaysFocus = selectTodaysFocus(source, referenceDate)
  const upcomingDeadlines = selectUpcomingDeadlines(source, referenceDate)

  return {
    stats,
    todaysFocus,
    upcomingDeadlines,
    attentionCount: upcomingDeadlines.length,
  }
}

export function getProductivitySummary(): ProductivitySummary {
  return calculateProductivitySummary(MOCK_WEEKLY_PRODUCTIVITY)
}

export function getRecentActivity(limit?: number): readonly ActivityItem[] {
  return getStoredActivity(limit)
}

export const dashboardService = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  toggleTaskCompletion,
  deleteTask,
  getDashboardOverview,
  getProductivitySummary,
  getRecentActivity,
} as const
