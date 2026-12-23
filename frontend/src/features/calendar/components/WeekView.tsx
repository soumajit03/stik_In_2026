import { CalendarTaskChip } from '@/features/calendar/components/CalendarTaskChip'
import { DayAgendaView } from '@/features/calendar/components/DayAgendaView'
import {
  CALENDAR_STATUS_STYLES,
  WEEKDAY_INITIALS,
  WEEKDAY_LABELS,
  formatHourLabel,
  getVisibleWeekHours,
  getWeekDates,
  parseLocalDate,
  splitDayTasks,
} from '@/features/calendar/utils/calendarUtils'
import type { TaskRecord } from '@/features/dashboard/types/dashboard'
import { resolveTaskStatus } from '@/services/taskSelectors'
import { cn } from '@/utils/cn'

interface WeekViewProps {
  anchorIso: string
  selectedDate: string
  todayIso: string
  tasksByDate: Map<string, TaskRecord[]>
  onSelectDate: (iso: string) => void
  onOpenDayView: (iso: string) => void
  onSelectTask: (task: TaskRecord) => void
  onToggleComplete: (task: TaskRecord) => void
  onCreateForDate: (iso: string) => void
}

export function WeekView({
  anchorIso,
  selectedDate,
  todayIso,
  tasksByDate,
  onSelectDate,
  onOpenDayView,
  onSelectTask,
  onToggleComplete,
  onCreateForDate,
}: WeekViewProps) {
  const weekDates = getWeekDates(anchorIso)
  const hours = getVisibleWeekHours(weekDates, tasksByDate)

  const splitByDate = weekDates.map((iso) => ({
    iso,
    ...splitDayTasks(tasksByDate.get(iso) ?? []),
  }))

  const hasAnyAllDay = splitByDate.some((day) => day.allDay.length > 0)
  const mobileSelectedDay = weekDates.includes(selectedDate) ? selectedDate : weekDates[0]

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Desktop / Tablet 7-column weekly grid */}
      <div className="hidden min-h-0 flex-1 flex-col overflow-hidden md:flex">
        {/* Sticky header row */}
        <div className="grid shrink-0 grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-surface-secondary/40">
          <div className="border-r border-border px-1 py-2 text-center text-[10px] font-medium uppercase text-muted-foreground">
            Time
          </div>
          {weekDates.map((iso, idx) => {
            const dateObj = parseLocalDate(iso)!
            const isToday = iso === todayIso
            const isSelected = iso === selectedDate
            return (
              <button
                key={iso}
                type="button"
                data-date={iso}
                onClick={() => onOpenDayView(iso)}
                aria-current={isToday ? 'date' : undefined}
                aria-label={`Open ${iso} day agenda`}
                className={cn(
                  'flex flex-col items-center gap-0.5 border-r border-border py-2 text-center transition-colors outline-none last:border-r-0',
                  'hover:bg-surface-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isSelected && 'bg-primary-subtle/50',
                )}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {WEEKDAY_LABELS[idx]}
                </span>
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                    isToday ? 'bg-primary text-primary-foreground' : 'text-foreground',
                  )}
                >
                  {dateObj.getDate()}
                </span>
              </button>
            )
          })}
        </div>

        {/* All-day row */}
        <div className="grid shrink-0 grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-surface/80">
          <div className="flex items-center justify-center border-r border-border px-1 py-2 text-[10px] font-medium text-muted-foreground">
            All day
          </div>
          {splitByDate.map(({ iso, allDay }) => (
            <div
              key={iso}
              onClick={() => onSelectDate(iso)}
              className={cn(
                'flex min-w-0 flex-col gap-1 border-r border-border p-1 last:border-r-0',
                hasAnyAllDay ? 'min-h-[40px]' : 'min-h-[28px]',
                iso === selectedDate && 'bg-primary-subtle/20',
              )}
            >
              {allDay.map((task) => (
                <CalendarTaskChip
                  key={task.id}
                  task={task}
                  variant="compact"
                  onSelect={onSelectTask}
                  onToggleComplete={onToggleComplete}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Hourly scrollable grid */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {hours.map((hour) => (
            <div
              key={hour}
              className="grid min-h-[46px] grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border/70 last:border-b-0"
            >
              <div className="border-r border-border pr-1.5 pt-1 text-right text-[10px] font-medium text-muted-foreground">
                {formatHourLabel(hour)}
              </div>
              {splitByDate.map(({ iso, timed }) => {
                const slotTasks = timed.filter((entry) => entry.hour === hour)
                return (
                  <div
                    key={`${iso}-${hour}`}
                    data-slot={`${iso}-${hour}`}
                    onClick={() => onSelectDate(iso)}
                    className={cn(
                      'flex min-w-0 flex-col gap-1 border-r border-border/70 p-0.5 last:border-r-0',
                      iso === selectedDate && 'bg-primary-subtle/15',
                    )}
                  >
                    {slotTasks.map(({ task }) => (
                      <CalendarTaskChip
                        key={task.id}
                        task={task}
                        variant="compact"
                        onSelect={onSelectTask}
                        onToggleComplete={onToggleComplete}
                      />
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile compact 7-day strip + selected day agenda */}
      <div className="flex min-h-0 flex-1 flex-col md:hidden">
        <div className="grid shrink-0 grid-cols-7 border-b border-border bg-surface-secondary/35">
          {weekDates.map((iso, idx) => {
            const dateObj = parseLocalDate(iso)!
            const dayTasks = tasksByDate.get(iso) ?? []
            const isToday = iso === todayIso
            const isSelected = iso === mobileSelectedDay

            return (
              <button
                key={iso}
                type="button"
                data-date={iso}
                onClick={() => onSelectDate(iso)}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSelected}
                aria-label={`${iso}, ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`}
                className={cn(
                  'flex flex-col items-center gap-1 py-2.5 transition-colors outline-none',
                  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isSelected && 'bg-primary-subtle/60',
                )}
              >
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                  {WEEKDAY_INITIALS[idx]}
                </span>
                <span
                  className={cn(
                    'inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold',
                    isToday
                      ? 'bg-primary text-primary-foreground'
                      : isSelected
                        ? 'bg-foreground/10 text-foreground'
                        : 'text-foreground',
                  )}
                >
                  {dateObj.getDate()}
                </span>
                <span className="flex h-1.5 items-center justify-center gap-0.5" aria-hidden="true">
                  {dayTasks.slice(0, 3).map((task) => (
                    <span
                      key={task.id}
                      className={cn(
                        'size-1.5 rounded-full',
                        CALENDAR_STATUS_STYLES[resolveTaskStatus(task)].dot,
                      )}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>

        <DayAgendaView
          dateIso={mobileSelectedDay}
          tasks={tasksByDate.get(mobileSelectedDay) ?? []}
          isToday={mobileSelectedDay === todayIso}
          compactHeader
          onSelectTask={onSelectTask}
          onToggleComplete={onToggleComplete}
          onCreateForDate={onCreateForDate}
        />
      </div>
    </div>
  )
}
