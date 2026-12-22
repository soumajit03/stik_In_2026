import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarClock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { DashboardTask, TaskPriority } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface UpcomingDeadlinesProps {
  tasks: readonly DashboardTask[]
}

const priorityDot: Record<TaskPriority, string> = {
  high: 'bg-destructive',
  medium: 'bg-warning',
  low: 'bg-success',
}

const priorityText: Record<TaskPriority, string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
}

export function UpcomingDeadlines({ tasks }: UpcomingDeadlinesProps) {
  return (
    <Card className="p-[var(--space-card)]">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="type-section-title text-foreground">Upcoming Deadlines</h3>
          <p className="type-secondary mt-1">Tasks needing attention soon</p>
        </div>
        <Link
          to="/calendar"
          aria-label="Open Calendar"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <ul className="divide-y divide-border border-t border-border">
        {tasks.map((task) => {
          const isOverdue = task.status === 'overdue'
          return (
            <li key={task.id} className="flex items-start gap-3 py-3.5">
              <span
                className={cn('mt-2 size-2 shrink-0 rounded-full', priorityDot[task.priority])}
                title={priorityText[task.priority]}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{task.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="type-meta inline-flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                    {task.dueLabel}
                  </span>
                  <span className="sr-only">{priorityText[task.priority]}</span>
                </div>
              </div>
              <Badge variant={isOverdue ? 'destructive' : 'outline'} className="shrink-0">
                {isOverdue ? 'Overdue' : 'Pending'}
              </Badge>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
