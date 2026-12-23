import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  CalendarX2,
  Circle,
  CircleCheck,
  Clock3,
  Tag,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { DashboardTask, TaskStatus } from '@/features/dashboard/types/dashboard'
import { PRIORITY_BADGE_VARIANT, PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import { cn } from '@/utils/cn'

interface TodaysFocusProps {
  tasks: readonly DashboardTask[]
  onToggleComplete?: (task: DashboardTask) => void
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

export function TodaysFocus({ tasks, onToggleComplete }: TodaysFocusProps) {
  return (
    <Card className="flex min-h-0 flex-col p-[var(--space-card)] lg:h-full lg:overflow-hidden lg:p-3 [@media(min-height:820px)]:p-4">
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3 lg:mb-1.5 [@media(min-height:820px)]:mb-2.5">
        <div className="min-w-0">
          <h3 className="type-section-title text-foreground lg:text-[15px] lg:leading-tight xl:text-base">
            Today&apos;s Focus
          </h3>
          <p className="type-secondary mt-0.5 lg:text-[11px] xl:text-xs">
            Tasks scheduled for today
          </p>
        </div>
        <Link
          to="/tasks"
          className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-success transition-colors outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring lg:text-xs dark:text-primary"
        >
          View all
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center border-t border-border py-10 text-center">
          <p className="text-sm font-medium text-foreground">No focus tasks for today</p>
          <p className="type-meta mt-1">
            You are all clear. Visit{' '}
            <Link to="/tasks" className="text-success hover:underline dark:text-primary">
              My Tasks
            </Link>{' '}
            to add or manage tasks.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:justify-start lg:overflow-y-auto">
          {tasks.map((task) => {
            const status = statusMeta[task.status]
            const StatusIcon = status.icon
            const isCompleted = task.status === 'completed'

            return (
              <li
                key={task.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-3 lg:py-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {onToggleComplete ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleComplete(task)
                      }}
                      aria-label={
                        isCompleted ? `Mark ${task.title} as pending` : `Complete ${task.title}`
                      }
                      aria-pressed={isCompleted}
                      className="flex size-7 shrink-0 items-center justify-center rounded-full transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <StatusIcon
                        className={cn('size-[17px] lg:size-4', status.className)}
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <StatusIcon
                      className={cn('size-[17px] shrink-0 lg:size-4', status.className)}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      title={task.title}
                      className={cn(
                        'truncate text-sm font-medium lg:text-[13px] lg:leading-tight',
                        isCompleted ? 'text-muted-foreground line-through' : 'text-foreground',
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="type-meta">{task.category}</span>
                      <span className="type-meta inline-flex items-center gap-1">
                        <Clock3 className="size-3" aria-hidden="true" />
                        {task.dueTime ? `${task.dueLabel} · ${task.dueTime}` : task.dueLabel}
                      </span>
                      <span className={cn('text-xs font-medium', status.className)}>
                        {status.label}
                      </span>
                      {task.tags && task.tags.length > 0 && (
                        <span
                          className="inline-flex flex-wrap items-center gap-1"
                          aria-label="Task tags"
                        >
                          {task.tags.slice(0, 2).map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="gap-0.5 px-1.5 py-0 text-[10px] font-medium"
                            >
                              <Tag
                                className="size-2.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="max-w-[90px] truncate">{tag}</span>
                            </Badge>
                          ))}
                          {task.tags.length > 2 && (
                            <Badge
                              variant="outline"
                              className="px-1 py-0 text-[10px] text-muted-foreground"
                            >
                              +{task.tags.length - 2}
                            </Badge>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pl-9 sm:shrink-0 sm:pl-0">
                  <Badge
                    variant={PRIORITY_BADGE_VARIANT[task.priority]}
                    className="lg:px-2 lg:py-0"
                  >
                    {PRIORITY_LABEL[task.priority]}
                  </Badge>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
