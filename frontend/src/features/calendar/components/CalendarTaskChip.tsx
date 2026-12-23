import { AlertCircle, CalendarX2, Circle, CircleCheck, Clock3, Repeat, Tag } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { CALENDAR_STATUS_STYLES } from '@/features/calendar/utils/calendarUtils'
import type { TaskRecord, TaskStatus } from '@/features/dashboard/types/dashboard'
import {
  PRIORITY_BADGE_VARIANT,
  PRIORITY_DOT_CLASS,
  PRIORITY_LABEL,
  getPriorityText,
} from '@/features/tasks/data/taskMetadata'
import { isRecurringTask } from '@/services/recurrenceEngine'
import { resolveTaskStatus } from '@/services/taskSelectors'
import { cn } from '@/utils/cn'

interface CalendarTaskChipProps {
  task: TaskRecord
  variant?: 'compact' | 'detailed'
  onSelect: (task: TaskRecord) => void
  onToggleComplete: (task: TaskRecord) => void
}

const STATUS_ICON: Record<TaskStatus, typeof Circle> = {
  completed: CircleCheck,
  pending: Circle,
  overdue: AlertCircle,
  missed: CalendarX2,
}

const STATUS_ICON_CLASS: Record<TaskStatus, string> = {
  completed: 'text-success',
  pending: 'text-muted-foreground',
  overdue: 'text-destructive',
  missed: 'text-warning',
}

export function CalendarTaskChip({
  task,
  variant = 'compact',
  onSelect,
  onToggleComplete,
}: CalendarTaskChipProps) {
  const status = resolveTaskStatus(task)
  const styles = CALENDAR_STATUS_STYLES[status]
  const StatusIcon = STATUS_ICON[status]
  const isCompleted = task.isCompleted
  const isMissed = Boolean(task.isMissed)
  const recurring = isRecurringTask(task)

  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'group flex w-full min-w-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] leading-tight transition-colors',
          styles.container,
        )}
      >
        {!isMissed ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleComplete(task)
            }}
            aria-label={
              isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`
            }
            aria-pressed={isCompleted}
            className="flex size-3.5 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <StatusIcon className={cn('size-3', STATUS_ICON_CLASS[status])} aria-hidden="true" />
          </button>
        ) : (
          <StatusIcon
            className={cn('size-3 shrink-0', STATUS_ICON_CLASS[status])}
            aria-hidden="true"
          />
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSelect(task)
          }}
          title={`${task.title}${task.dueTime ? ` · ${task.dueTime}` : ''} · ${getPriorityText(task.priority)} · ${styles.label}`}
          className="flex min-w-0 flex-1 items-center gap-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn('size-1.5 shrink-0 rounded-full', PRIORITY_DOT_CLASS[task.priority])}
            aria-hidden="true"
          />
          <span
            className={cn('min-w-0 flex-1 truncate font-medium', isCompleted && 'line-through')}
          >
            {task.dueTime && <span className="mr-1 font-normal opacity-80">{task.dueTime}</span>}
            {task.title}
          </span>
        </button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex w-full min-w-0 items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors',
        styles.container,
      )}
    >
      {!isMissed ? (
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-label={
            isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`
          }
          aria-pressed={isCompleted}
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <StatusIcon className={cn('size-[17px]', STATUS_ICON_CLASS[status])} aria-hidden="true" />
        </button>
      ) : (
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center">
          <StatusIcon className={cn('size-[17px]', STATUS_ICON_CLASS[status])} aria-hidden="true" />
        </span>
      )}

      <button
        type="button"
        onClick={() => onSelect(task)}
        className="min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className={cn(
              'min-w-0 flex-1 break-words text-sm font-medium text-foreground',
              isCompleted && 'text-muted-foreground line-through',
              isMissed && 'text-muted-foreground',
            )}
          >
            {task.title}
          </p>
          <Badge variant={PRIORITY_BADGE_VARIANT[task.priority]} className="shrink-0">
            {PRIORITY_LABEL[task.priority]}
          </Badge>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span>{task.category}</span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3" aria-hidden="true" />
            {task.dueTime ? task.dueTime : 'All day'}
          </span>
          <span className={cn('font-medium', STATUS_ICON_CLASS[status])}>{styles.label}</span>
          {recurring && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3" aria-hidden="true" />
              Recurring
            </span>
          )}
        </div>

        {task.tags && task.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {task.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1 px-1.5 py-0 text-[10px]">
                <Tag className="size-2.5 text-muted-foreground" aria-hidden="true" />
                {tag}
              </Badge>
            ))}
            {task.tags.length > 3 && (
              <Badge variant="outline" className="px-1.5 py-0 text-[10px] text-muted-foreground">
                +{task.tags.length - 3}
              </Badge>
            )}
          </div>
        )}
      </button>
    </div>
  )
}
