import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Circle, CircleCheck, Clock3 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PRIORITY_BADGE_VARIANT, PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import { useTasks } from '@/hooks/useDashboardData'
import { selectTodaysFocus } from '@/services/taskSelectors'
import { taskService } from '@/services/taskService'
import { cn } from '@/utils/cn'

export function DailyActiveTasksSection() {
  const tasks = useTasks()
  const todaysTasks = useMemo(() => selectTodaysFocus(tasks), [tasks])

  const completedCount = todaysTasks.filter((t) => t.status === 'completed').length
  const pendingCount = todaysTasks.length - completedCount

  return (
    <section aria-labelledby="daily-active-tasks-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 id="daily-active-tasks-heading" className="type-section-title text-foreground">
            Daily Active Tasks
          </h3>
          <p className="type-meta mt-0.5">
            {todaysTasks.length === 0
              ? 'Tasks due today sync automatically from My Tasks'
              : `${pendingCount} pending · ${completedCount} completed today (synced live)`}
          </p>
        </div>

        <Link
          to="/tasks"
          className="inline-flex shrink-0 items-center gap-1 rounded-md text-xs font-medium text-success transition-colors outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring dark:text-primary"
        >
          Manage tasks
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <Card className="overflow-hidden">
        {todaysTasks.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm font-medium text-foreground">No active tasks due today</p>
            <p className="type-meta mt-1">
              Tasks scheduled for today appear here automatically from{' '}
              <Link to="/tasks" className="text-success hover:underline dark:text-primary">
                My Tasks
              </Link>
              .
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border" aria-label="Tasks due today">
            {todaysTasks.map((task) => {
              const isCompleted = task.status === 'completed'
              return (
                <li
                  key={task.id}
                  className="flex flex-col gap-2 px-4 py-2 transition-colors hover:bg-surface-secondary/40 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => taskService.toggleTaskCompletion(task.id)}
                      aria-label={
                        isCompleted
                          ? `Mark "${task.title}" as pending`
                          : `Mark "${task.title}" as completed`
                      }
                      aria-pressed={isCompleted}
                      className="flex size-7 shrink-0 items-center justify-center rounded-full transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {isCompleted ? (
                        <CircleCheck className="size-[18px] text-success" aria-hidden="true" />
                      ) : (
                        <Circle className="size-[18px] text-muted-foreground" aria-hidden="true" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        title={task.title}
                        className={cn(
                          'truncate text-sm font-medium',
                          isCompleted ? 'text-muted-foreground line-through' : 'text-foreground',
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="type-meta">{task.category}</span>
                        {task.dueTime && (
                          <span className="type-meta inline-flex items-center gap-1">
                            <Clock3 className="size-3" aria-hidden="true" />
                            {task.dueTime}
                          </span>
                        )}
                        <span
                          className={cn(
                            'text-xs font-medium',
                            isCompleted ? 'text-success' : 'text-muted-foreground',
                          )}
                        >
                          {isCompleted ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-9 sm:shrink-0 sm:pl-0">
                    <Badge variant={PRIORITY_BADGE_VARIANT[task.priority]}>
                      {PRIORITY_LABEL[task.priority]}
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </section>
  )
}
