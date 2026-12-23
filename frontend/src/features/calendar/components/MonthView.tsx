import { CalendarTaskChip } from '@/features/calendar/components/CalendarTaskChip'
import { DayAgendaView } from '@/features/calendar/components/DayAgendaView'
import {
  CALENDAR_STATUS_STYLES,
  WEEKDAY_INITIALS,
  WEEKDAY_LABELS,
  getMonthGridDates,
} from '@/features/calendar/utils/calendarUtils'
import type { TaskRecord } from '@/features/dashboard/types/dashboard'
import { resolveTaskStatus } from '@/services/taskSelectors'
import { cn } from '@/utils/cn'

interface MonthViewProps {
  anchorIso: string
  selectedDate: string
  todayIso: string
  tasksByDate: Map<string, TaskRecord[]>
  onSelectDate: (iso: string) => void
  onSelectTask: (task: TaskRecord) => void
  onToggleComplete: (task: TaskRecord) => void
  onCreateForDate: (iso: string) => void
}

export function MonthView({
  anchorIso,
  selectedDate,
  todayIso,
  tasksByDate,
  onSelectDate,
  onSelectTask,
  onToggleComplete,
  onCreateForDate,
}: MonthViewProps) {
  const cells = getMonthGridDates(anchorIso, todayIso)
  const rowCount = cells.length / 7
  const selectedDayTasks = tasksByDate.get(selectedDate) ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Weekday labels */}
      <div className="grid shrink-0 grid-cols-7 border-b border-border bg-surface-secondary/40">
        {WEEKDAY_LABELS.map((label, idx) => (
          <div
            key={label}
            className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{WEEKDAY_INITIALS[idx]}</span>
          </div>
        ))}
      </div>

      {/* Desktop / Tablet 7-column rich month grid */}
      <div
        className={cn(
          'hidden min-h-0 flex-1 grid-cols-7 divide-x divide-y divide-border overflow-y-auto md:grid',
          rowCount === 5 ? 'md:grid-rows-5' : 'md:grid-rows-6',
        )}
      >
        {cells.map((cell) => {
          const dayTasks = tasksByDate.get(cell.iso) ?? []
          const isSelected = cell.iso === selectedDate

          return (
            <div
              key={cell.iso}
              data-date={cell.iso}
              onClick={() => onSelectDate(cell.iso)}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onSelectDate(cell.iso)
                }
              }}
              role="button"
              tabIndex={0}
              aria-current={cell.isToday ? 'date' : undefined}
              aria-label={`${cell.iso}, ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}${
                cell.isToday ? ', today' : ''
              }${isSelected ? ', selected' : ''}`}
              className={cn(
                'flex min-h-[104px] min-w-0 cursor-pointer flex-col gap-1 overflow-hidden p-1.5 text-left transition-colors outline-none lg:min-h-0',
                'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                !cell.inCurrentMonth && 'bg-surface-secondary/25 text-muted-foreground/70',
                cell.inCurrentMonth && 'bg-surface hover:bg-surface-secondary/30',
                isSelected && 'bg-primary-subtle/45 ring-1 ring-inset ring-primary/50',
              )}
            >
              <div className="flex shrink-0 items-center justify-between gap-1">
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                    cell.isToday
                      ? 'bg-primary text-primary-foreground'
                      : isSelected
                        ? 'text-success dark:text-primary'
                        : cell.inCurrentMonth
                          ? 'text-foreground'
                          : 'text-muted-foreground/70',
                  )}
                >
                  {cell.day}
                </span>
                {dayTasks.length > 0 && (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {dayTasks.length}
                  </span>
                )}
              </div>

              <div
                data-cell-scroll={cell.iso}
                className="calendar-cell-scroll flex min-h-0 flex-1 flex-col gap-1 pr-0.5 [&>*]:shrink-0"
              >
                {dayTasks.map((task) => (
                  <CalendarTaskChip
                    key={task.id}
                    task={task}
                    variant="compact"
                    onSelect={onSelectTask}
                    onToggleComplete={onToggleComplete}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Mobile compact month grid + selected day agenda */}
      <div className="flex min-h-0 flex-1 flex-col md:hidden">
        <div className="grid shrink-0 grid-cols-7 border-b border-border bg-surface">
          {cells.map((cell) => {
            const dayTasks = tasksByDate.get(cell.iso) ?? []
            const isSelected = cell.iso === selectedDate
            return (
              <button
                key={cell.iso}
                type="button"
                data-date={cell.iso}
                onClick={() => onSelectDate(cell.iso)}
                aria-current={cell.isToday ? 'date' : undefined}
                aria-pressed={isSelected}
                aria-label={`${cell.iso}, ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`}
                className={cn(
                  'flex h-12 flex-col items-center justify-center gap-1 border-b border-border/50 transition-colors outline-none',
                  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  !cell.inCurrentMonth && 'text-muted-foreground/60',
                  isSelected && 'bg-primary-subtle/60',
                )}
              >
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                    cell.isToday
                      ? 'bg-primary text-primary-foreground'
                      : isSelected
                        ? 'bg-foreground/10 text-foreground'
                        : 'text-inherit',
                  )}
                >
                  {cell.day}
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
                  {dayTasks.length > 3 && (
                    <span className="size-1 rounded-full bg-muted-foreground/70" />
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <DayAgendaView
          dateIso={selectedDate}
          tasks={selectedDayTasks}
          isToday={selectedDate === todayIso}
          compactHeader
          onSelectTask={onSelectTask}
          onToggleComplete={onToggleComplete}
          onCreateForDate={onCreateForDate}
        />
      </div>
    </div>
  )
}
