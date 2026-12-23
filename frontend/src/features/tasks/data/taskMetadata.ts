import type { TaskPriority } from '@/features/dashboard/types/dashboard'

export type PriorityBadgeVariant = 'critical' | 'destructive' | 'warning' | 'success'

export const PRIORITY_BADGE_VARIANT: Record<TaskPriority, PriorityBadgeVariant> = {
  critical: 'critical',
  high: 'destructive',
  medium: 'warning',
  low: 'success',
  easy: 'success',
}

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  easy: 'Easy',
}

export const PRIORITY_DOT_CLASS: Record<TaskPriority, string> = {
  critical: 'bg-destructive ring-2 ring-destructive/35',
  high: 'bg-destructive',
  medium: 'bg-warning',
  low: 'bg-success',
  easy: 'bg-success',
}

export function getPriorityText(priority: TaskPriority): string {
  return `${PRIORITY_LABEL[priority]} priority`
}
