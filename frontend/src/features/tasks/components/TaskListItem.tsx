import {
  AlertCircle,
  AlertTriangle,
  CalendarX2,
  Circle,
  CircleCheck,
  Clock3,
  Eye,
  Pencil,
  Repeat,
  Tag,
  Trash2,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { TaskRecord, TaskStatus } from '@/features/dashboard/types/dashboard'
import { PRIORITY_BADGE_VARIANT, PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import {
  getRecurrenceLabel,
  isCarryForwardPriority,
  isRecurringTask,
} from '@/services/recurrenceEngine'
import { formatRelativeDueLabel, getOverdueDays, resolveTaskStatus } from '@/services/taskSelectors'
import { cn } from '@/utils/cn'

interface TaskListItemProps {
  task: TaskRecord
  onView: (task: TaskRecord) => void
  onEdit: (task: TaskRecord) => void
  onDelete: (task: TaskRecord) => void
  onToggleComplete?: (task: TaskRecord) => void
}

const statusMeta: Record<TaskStatus, { label: string; icon: typeof Circle; className: string }> = {
  completed: {
    label: 'Completed',
    icon: CircleCheck,
    className: 'text-success',
  },
  pending: {
    label: 'Pending',
    icon: Circle,
    className: 'text-muted-foreground',
  },
  overdue: {
    label: 'Overdue',
    icon: AlertCircle,
    className: 'text-destructive',
  },
  missed: {
    label: 'Missed',
    icon: CalendarX2,
    className: 'text-warning',
  },
}

export function TaskListItem({
  task,
  onView,
  onEdit,
  onDelete,
  onToggleComplete,
}: TaskListItemProps) {
  const status = resolveTaskStatus(task)
  const meta = statusMeta[status]
  const StatusIcon = meta.icon
  const dueLabel = formatRelativeDueLabel(task.dueDate)
  const isCompleted = task.isCompleted
  const isMissed = Boolean(task.isMissed)
  const recurring = isRecurringTask(task)
  const overdueDays = getOverdueDays(task)
  const showCarryForwardReminder =
    recurring && isCarryForwardPriority(task.priority) && status === 'overdue'

  return (
    <li className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-surface-secondary/45 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        {!isMissed && onToggleComplete ? (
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
            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <StatusIcon className={cn('size-[18px]', meta.className)} aria-hidden="true" />
          </button>
        ) : (
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center">
            <StatusIcon className={cn('size-[18px]', meta.className)} aria-hidden="true" />
          </span>
        )}

        <button
          type="button"
          onClick={() => onView(task)}
          className="min-w-0 flex-1 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p
            title={task.title}
            className={cn(
              'truncate text-sm font-medium',
              isCompleted
                ? 'text-muted-foreground line-through'
                : isMissed
                  ? 'text-muted-foreground'
                  : 'text-foreground',
            )}
          >
            {task.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="type-meta">{task.category}</span>
            <span className="type-meta inline-flex items-center gap-1">
              <Clock3 className="size-3" aria-hidden="true" />
              {task.dueDate
                ? task.dueTime
                  ? `${dueLabel} · ${task.dueTime}`
                  : dueLabel
                : task.dueTime
                  ? `No due date · ${task.dueTime}`
                  : 'No due date'}
            </span>
            <span className={cn('text-xs font-medium', meta.className)}>{meta.label}</span>
            {recurring && (
              <span className="type-meta inline-flex items-center gap-1">
                <Repeat className="size-3" aria-hidden="true" />
                {getRecurrenceLabel(task.recurrenceFrequency)}
                {task.recurrenceEnabled === false ? ' · Stopped' : ''}
              </span>
            )}
            {task.isTodayFocus && !isMissed && (
              <span className="text-xs font-medium text-success dark:text-primary">
                Today&apos;s Focus
              </span>
            )}
          </div>
          {task.tags && task.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1" aria-label="Task tags">
              {task.tags.slice(0, 3).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="gap-1 px-1.5 py-0 text-[11px] font-medium"
                >
                  <Tag className="size-2.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{tag}</span>
                </Badge>
              ))}
              {task.tags.length > 3 && (
                <Badge variant="outline" className="px-1.5 py-0 text-[11px] text-muted-foreground">
                  +{task.tags.length - 3}
                </Badge>
              )}
            </div>
          )}
          {showCarryForwardReminder && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-destructive">
              <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
              Reminder: incomplete since {task.dueDate} ({overdueDays}d overdue)
            </p>
          )}
        </button>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 pl-8 sm:justify-end sm:pl-0">
        <Badge variant={PRIORITY_BADGE_VARIANT[task.priority]}>
          {PRIORITY_LABEL[task.priority]}
        </Badge>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onView(task)
            }}
            aria-label={`View task "${task.title}"`}
            className="size-8"
          >
            <Eye className="size-4" aria-hidden="true" />
          </Button>
          {!isMissed && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(task)
              }}
              aria-label={`Edit task "${task.title}"`}
              className="size-8"
            >
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(task)
            }}
            aria-label={`Delete task "${task.title}"`}
            className="size-8 text-muted-foreground hover:bg-destructive/12 hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  )
}
