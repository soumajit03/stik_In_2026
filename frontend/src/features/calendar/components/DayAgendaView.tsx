import { CalendarPlus, Clock3, Sun } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CalendarTaskChip } from '@/features/calendar/components/CalendarTaskChip'
import { formatShortDateLabel, splitDayTasks } from '@/features/calendar/utils/calendarUtils'
import type { TaskRecord } from '@/features/dashboard/types/dashboard'
import { resolveTaskStatus } from '@/services/taskSelectors'

interface DayAgendaViewProps {
  dateIso: string
  tasks: readonly TaskRecord[]
  isToday: boolean
  compactHeader?: boolean
  onSelectTask: (task: TaskRecord) => void
  onToggleComplete: (task: TaskRecord) => void
  onCreateForDate: (dateIso: string) => void
}

export function DayAgendaView({
  dateIso,
  tasks,
  isToday,
  compactHeader = false,
  onSelectTask,
  onToggleComplete,
  onCreateForDate,
}: DayAgendaViewProps) {
  const { allDay, timed } = splitDayTasks(tasks)

  let completedCount = 0
  let overdueCount = 0
  let missedCount = 0
  for (const task of tasks) {
    const status = resolveTaskStatus(task)
    if (status === 'completed') completedCount += 1
    else if (status === 'overdue') overdueCount += 1
    else if (status === 'missed') missedCount += 1
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-secondary/35 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3
              className={
                compactHeader
                  ? 'text-sm font-semibold text-foreground'
                  : 'type-section-title text-foreground'
              }
            >
              {formatShortDateLabel(dateIso)}
            </h3>
            {isToday && (
              <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-success dark:text-primary">
                Today
              </span>
            )}
          </div>
          <p className="type-meta mt-0.5">
            {tasks.length === 0
              ? 'No tasks scheduled'
              : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}${
                  completedCount > 0 ? ` · ${completedCount} done` : ''
                }${overdueCount > 0 ? ` · ${overdueCount} overdue` : ''}${
                  missedCount > 0 ? ` · ${missedCount} missed` : ''
                }`}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onCreateForDate(dateIso)}
          className="h-8 gap-1.5 text-xs"
        >
          <CalendarPlus className="size-3.5" aria-hidden="true" />
          Add task
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-surface-secondary text-muted-foreground">
              <CalendarPlus className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">No tasks scheduled for this day</p>
            <p className="type-meta mt-1 max-w-xs">
              Add a task with a due date of {formatShortDateLabel(dateIso)} to plan your schedule.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => onCreateForDate(dateIso)}
              className="mt-4"
            >
              Create Task for This Day
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            {allDay.length > 0 && (
              <section aria-label="All-day tasks" className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Sun className="size-3.5" aria-hidden="true" />
                  All-day ({allDay.length})
                </div>
                <div className="space-y-2">
                  {allDay.map((task) => (
                    <CalendarTaskChip
                      key={task.id}
                      task={task}
                      variant="detailed"
                      onSelect={onSelectTask}
                      onToggleComplete={onToggleComplete}
                    />
                  ))}
                </div>
              </section>
            )}

            {timed.length > 0 && (
              <section aria-label="Scheduled tasks" className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  Scheduled ({timed.length})
                </div>
                <ol className="space-y-2.5">
                  {timed.map(({ task }) => (
                    <li
                      key={task.id}
                      className="grid grid-cols-1 gap-1.5 sm:grid-cols-[78px_1fr] sm:items-start sm:gap-3"
                    >
                      <span className="pt-0.5 text-xs font-semibold text-muted-foreground sm:pt-3 sm:text-right">
                        {task.dueTime}
                      </span>
                      <CalendarTaskChip
                        task={task}
                        variant="detailed"
                        onSelect={onSelectTask}
                        onToggleComplete={onToggleComplete}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
