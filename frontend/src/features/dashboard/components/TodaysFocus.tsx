import { Link } from 'react-router-dom'
import { AlertCircle, ArrowUpRight, Circle, CircleCheck, Clock3 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { DashboardTask, TaskPriority, TaskStatus } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface TodaysFocusProps {
  tasks: readonly DashboardTask[]
}

const priorityBadgeVariant: Record<TaskPriority, 'destructive' | 'warning' | 'success'> = {
  high: 'destructive',
  medium: 'warning',
  low: 'success',
}

const priorityLabel: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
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
}

export function TodaysFocus({ tasks }: TodaysFocusProps) {
  return (
    <Card className="p-[var(--space-card)]">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="type-section-title text-foreground">Today&apos;s Focus</h3>
          <p className="type-secondary mt-1">Priority sample tasks for today</p>
        </div>
        <Link
          to="/tasks"
          className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-success transition-colors outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring dark:text-primary"
        >
          View all
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <ul className="divide-y divide-border border-t border-border">
        {tasks.map((task) => {
          const status = statusMeta[task.status]
          const StatusIcon = status.icon
          const isCompleted = task.status === 'completed'

          return (
            <li
              key={task.id}
              className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <StatusIcon
                  className={cn('mt-0.5 size-[18px] shrink-0', status.className)}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-sm font-medium',
                      isCompleted ? 'text-muted-foreground line-through' : 'text-foreground',
                    )}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="type-meta">{task.category}</span>
                    <span className="type-meta inline-flex items-center gap-1">
                      <Clock3 className="size-3.5" aria-hidden="true" />
                      {task.dueTime ? `${task.dueLabel} · ${task.dueTime}` : task.dueLabel}
                    </span>
                    <span className={cn('text-xs font-medium', status.className)}>
                      {status.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pl-7 sm:shrink-0 sm:pl-0">
                <Badge variant={priorityBadgeVariant[task.priority]}>
                  {priorityLabel[task.priority]}
                </Badge>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
