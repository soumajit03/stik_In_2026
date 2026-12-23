import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarClock, ChevronDown, ChevronUp } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { DashboardTask } from '@/features/dashboard/types/dashboard'
import { PRIORITY_DOT_CLASS, getPriorityText } from '@/features/tasks/data/taskMetadata'
import { cn } from '@/utils/cn'

interface UpcomingDeadlinesProps {
  tasks: readonly DashboardTask[]
  attentionCount?: number
}

const PANEL_ID = 'upcoming-deadlines-panel'

export function UpcomingDeadlines({ tasks, attentionCount }: UpcomingDeadlinesProps) {
  const [expanded, setExpanded] = useState(false)
  const badgeCount = attentionCount ?? tasks.filter((task) => task.status !== 'completed').length

  return (
    <Card className="flex max-h-full min-h-0 flex-col overflow-hidden p-[var(--space-card)] transition-shadow lg:p-3 [@media(min-height:820px)]:p-4">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={PANEL_ID}
          aria-label={`${expanded ? 'Collapse' : 'Expand'} Upcoming Deadlines (${badgeCount} ${
            badgeCount === 1 ? 'task' : 'tasks'
          } needing attention)`}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg text-left transition-colors outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <div className="min-w-0">
            <h3 className="type-section-title text-foreground lg:text-[15px] lg:leading-tight xl:text-base">
              Upcoming Deadlines
            </h3>
            <p className="type-secondary mt-0.5 truncate lg:text-[11px] xl:text-xs">
              {badgeCount > 0 ? 'Tasks needing attention soon' : 'All caught up on deadlines'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {badgeCount > 0 ? (
              <span
                aria-hidden="true"
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-none text-white dark:bg-red-600"
              >
                {badgeCount}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-secondary px-1.5 text-[11px] font-semibold leading-none text-muted-foreground"
              >
                0
              </span>
            )}
            <span className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              {expanded ? (
                <ChevronUp className="size-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4" aria-hidden="true" />
              )}
            </span>
          </div>
        </button>

        <Link
          to="/calendar"
          aria-label="Open Calendar"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div
        id={PANEL_ID}
        aria-hidden={!expanded}
        className={cn(
          'grid min-h-0 transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none',
          expanded
            ? 'mt-3 grid-rows-[1fr] opacity-100 lg:mt-2 [@media(min-height:820px)]:mt-2.5'
            : 'mt-0 grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          {tasks.length === 0 ? (
            <p className="type-meta border-t border-border py-4 text-center">
              No upcoming deadlines needing attention.
            </p>
          ) : (
            <ul
              className={cn(
                'max-h-[420px] divide-y divide-border overflow-y-auto border-t border-border lg:max-h-full',
                !expanded && 'invisible',
              )}
            >
              {tasks.map((task) => {
                const isOverdue = task.status === 'overdue'
                return (
                  <li key={task.id} className="flex items-center gap-2.5 py-3 lg:gap-2.5 lg:py-3.5">
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        PRIORITY_DOT_CLASS[task.priority],
                      )}
                      title={getPriorityText(task.priority)}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        title={task.title}
                        className="truncate text-sm font-medium text-foreground lg:text-[13px] lg:leading-tight"
                      >
                        {task.title}
                      </p>
                      <span className="type-meta inline-flex items-center gap-1 xl:hidden">
                        <CalendarClock className="size-3" aria-hidden="true" />
                        {task.dueLabel}
                      </span>
                    </div>
                    <span className="type-meta hidden shrink-0 whitespace-nowrap xl:inline">
                      {task.dueLabel}
                    </span>
                    <span className="sr-only">
                      Due {task.dueLabel}, {getPriorityText(task.priority)}
                    </span>
                    <Badge
                      variant={isOverdue ? 'destructive' : 'outline'}
                      className="shrink-0 lg:px-2 lg:py-0 lg:text-[11px]"
                    >
                      {isOverdue ? 'Overdue' : 'Pending'}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}
