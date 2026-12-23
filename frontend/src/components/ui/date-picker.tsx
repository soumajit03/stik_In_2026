import * as React from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { isValidIsoDate, toLocalIsoDate } from '@/services/taskSelectors'
import { cn } from '@/utils/cn'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

type CalendarView = 'days' | 'months' | 'years'

interface CalendarCell {
  iso: string
  day: number
  inCurrentMonth: boolean
}

function parseParts(iso: string): { year: number; month0: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number)
  return { year: y, month0: m - 1, day: d }
}

function buildMonthGrid(year: number, month0: number): CalendarCell[] {
  const firstDayOfWeek = new Date(year, month0, 1).getDay()
  const daysInMonth = new Date(year, month0 + 1, 0).getDate()
  const prevMonthDays = new Date(year, month0, 0).getDate()

  const cells: CalendarCell[] = []

  for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i
    const date = new Date(year, month0 - 1, day)
    cells.push({ iso: toLocalIsoDate(date), day, inCurrentMonth: false })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month0, day)
    cells.push({ iso: toLocalIsoDate(date), day, inCurrentMonth: true })
  }

  const remainder = 42 - cells.length
  for (let day = 1; day <= remainder; day += 1) {
    const date = new Date(year, month0 + 1, day)
    cells.push({ iso: toLocalIsoDate(date), day, inCurrentMonth: false })
  }

  return cells
}

function formatTriggerDate(iso: string): string {
  if (!isValidIsoDate(iso)) return ''
  const { year, month0, day } = parseParts(iso)
  return new Date(year, month0, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export interface DatePickerProps {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  disabled = false,
  clearable = true,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const todayIso = toLocalIsoDate()
  const todayParts = parseParts(todayIso)
  const initialDate = isValidIsoDate(value) ? parseParts(value) : todayParts

  const [view, setView] = React.useState<CalendarView>('days')
  const [viewYear, setViewYear] = React.useState(initialDate.year)
  const [viewMonth0, setViewMonth0] = React.useState(initialDate.month0)
  const [yearPageStart, setYearPageStart] = React.useState(initialDate.year - 4)
  const [focusedIso, setFocusedIso] = React.useState(isValidIsoDate(value) ? value : todayIso)
  const gridRef = React.useRef<HTMLDivElement | null>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      const target = isValidIsoDate(value) ? value : todayIso
      const parts = parseParts(target)
      setView('days')
      setViewYear(parts.year)
      setViewMonth0(parts.month0)
      setYearPageStart(parts.year - 4)
      setFocusedIso(target)
    }
    setOpen(nextOpen)
  }

  const cells = React.useMemo(() => buildMonthGrid(viewYear, viewMonth0), [viewYear, viewMonth0])

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth0 + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth0(next.getMonth())
  }

  const handlePrev = () => {
    if (view === 'years') {
      setYearPageStart((prev) => prev - 12)
    } else if (view === 'months') {
      setViewYear((prev) => prev - 1)
    } else {
      shiftMonth(-1)
    }
  }

  const handleNext = () => {
    if (view === 'years') {
      setYearPageStart((prev) => prev + 12)
    } else if (view === 'months') {
      setViewYear((prev) => prev + 1)
    } else {
      shiftMonth(1)
    }
  }

  const selectDate = (iso: string) => {
    onChange(iso)
    setOpen(false)
  }

  const handleGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const stepMap: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    const delta = stepMap[event.key]
    if (delta === undefined) return
    event.preventDefault()
    event.stopPropagation()

    const parts = parseParts(focusedIso)
    const nextDate = new Date(parts.year, parts.month0, parts.day + delta)
    const nextIso = toLocalIsoDate(nextDate)
    setFocusedIso(nextIso)
    setViewYear(nextDate.getFullYear())
    setViewMonth0(nextDate.getMonth())

    requestAnimationFrame(() => {
      const btn = gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${nextIso}"]`)
      btn?.focus()
    })
  }

  const displayText = isValidIsoDate(value) ? formatTriggerDate(value) : ''
  const yearsPage = Array.from({ length: 12 }, (_, idx) => yearPageStart + idx)

  return (
    <div className={cn('relative flex items-center', className)}>
      <DropdownMenuPrimitive.Root open={open} onOpenChange={handleOpenChange}>
        <DropdownMenuPrimitive.Trigger asChild disabled={disabled}>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            data-slot="date-picker-trigger"
            className={cn(
              'flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-surface px-3 py-2 text-left text-sm text-foreground transition-colors outline-none',
              clearable && displayText && 'pr-9',
              'hover:border-muted-foreground/50 hover:bg-surface-secondary/35',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
              'data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring/25',
              'aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span
              className={cn('min-w-0 flex-1 truncate', !displayText && 'text-muted-foreground')}
            >
              {displayText || placeholder}
            </span>
          </button>
        </DropdownMenuPrimitive.Trigger>

        <DropdownMenuPrimitive.Portal>
          <DropdownMenuPrimitive.Content
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={12}
            avoidCollisions
            sticky="always"
            updatePositionStrategy="always"
            onEscapeKeyDown={(event) => {
              event.stopPropagation()
            }}
            className={cn(
              'z-[60] max-h-[var(--radix-dropdown-menu-content-available-height)] w-[min(calc(100vw-1.5rem),16.5rem)] overflow-y-auto rounded-xl border border-border bg-popover p-2.5 text-popover-foreground shadow-[var(--shadow-overlay)] outline-none',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            )}
          >
            <div className="mb-1.5 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label={
                  view === 'years'
                    ? 'Previous 12 years'
                    : view === 'months'
                      ? 'Previous year'
                      : 'Previous month'
                }
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </button>

              <div className="flex min-w-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setView((prev) => (prev === 'months' ? 'days' : 'months'))}
                  aria-label="Choose month"
                  aria-expanded={view === 'months'}
                  className={cn(
                    'inline-flex h-7 items-center gap-0.5 rounded-md px-1.5 text-xs font-semibold transition-colors outline-none',
                    'focus-visible:ring-2 focus-visible:ring-ring',
                    view === 'months'
                      ? 'bg-primary-subtle text-success dark:text-primary'
                      : 'text-foreground hover:bg-surface-secondary',
                  )}
                >
                  <span>{MONTH_SHORT[viewMonth0]}</span>
                  <ChevronDown
                    className={cn(
                      'size-3 text-muted-foreground transition-transform duration-150',
                      view === 'months' && 'rotate-180 text-success dark:text-primary',
                    )}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (view === 'years') {
                      setView('days')
                    } else {
                      setYearPageStart(viewYear - 4)
                      setView('years')
                    }
                  }}
                  aria-label="Choose year"
                  aria-expanded={view === 'years'}
                  className={cn(
                    'inline-flex h-7 items-center gap-0.5 rounded-md px-1.5 text-xs font-semibold tabular-nums transition-colors outline-none',
                    'focus-visible:ring-2 focus-visible:ring-ring',
                    view === 'years'
                      ? 'bg-primary-subtle text-success dark:text-primary'
                      : 'text-foreground hover:bg-surface-secondary',
                  )}
                >
                  <span>{viewYear}</span>
                  <ChevronDown
                    className={cn(
                      'size-3 text-muted-foreground transition-transform duration-150',
                      view === 'years' && 'rotate-180 text-success dark:text-primary',
                    )}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label={
                  view === 'years'
                    ? 'Next 12 years'
                    : view === 'months'
                      ? 'Next year'
                      : 'Next month'
                }
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-[218px]">
              {view === 'months' && (
                <div
                  role="grid"
                  aria-label={`Select month for ${viewYear}`}
                  className="grid min-h-[218px] grid-cols-3 content-center gap-1.5"
                >
                  {MONTH_NAMES.map((name, monthIdx) => {
                    const isCurrent = monthIdx === viewMonth0
                    const isThisMonth =
                      viewYear === todayParts.year && monthIdx === todayParts.month0

                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setViewMonth0(monthIdx)
                          setView('days')
                        }}
                        aria-pressed={isCurrent}
                        aria-label={`${name} ${viewYear}`}
                        className={cn(
                          'inline-flex h-9 items-center justify-center rounded-md text-xs font-medium transition-colors outline-none',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          isCurrent
                            ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover'
                            : isThisMonth
                              ? 'bg-primary-subtle font-semibold text-success ring-1 ring-success/40 dark:text-primary dark:ring-primary/40'
                              : 'text-foreground hover:bg-surface-secondary',
                        )}
                      >
                        {MONTH_SHORT[monthIdx]}
                      </button>
                    )
                  })}
                </div>
              )}

              {view === 'years' && (
                <div className="flex min-h-[218px] flex-col justify-center">
                  <p className="mb-2 text-center text-[11px] font-medium text-muted-foreground tabular-nums">
                    {yearsPage[0]} – {yearsPage[yearsPage.length - 1]}
                  </p>
                  <div role="grid" aria-label="Select year" className="grid grid-cols-3 gap-1.5">
                    {yearsPage.map((year) => {
                      const isSelectedYear = year === viewYear
                      const isThisYear = year === todayParts.year

                      return (
                        <button
                          key={year}
                          type="button"
                          onClick={() => {
                            setViewYear(year)
                            setView('days')
                          }}
                          aria-pressed={isSelectedYear}
                          className={cn(
                            'inline-flex h-9 items-center justify-center rounded-md text-xs font-medium tabular-nums transition-colors outline-none',
                            'focus-visible:ring-2 focus-visible:ring-ring',
                            isSelectedYear
                              ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover'
                              : isThisYear
                                ? 'bg-primary-subtle font-semibold text-success ring-1 ring-success/40 dark:text-primary dark:ring-primary/40'
                                : 'text-foreground hover:bg-surface-secondary',
                          )}
                        >
                          {year}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {view === 'days' && (
                <>
                  <div className="mb-0.5 grid grid-cols-7 gap-0.5 text-center">
                    {WEEKDAYS.map((day) => (
                      <span
                        key={day}
                        className="py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {day}
                      </span>
                    ))}
                  </div>

                  <div
                    ref={gridRef}
                    role="grid"
                    aria-label={`${MONTH_NAMES[viewMonth0]} ${viewYear}`}
                    onKeyDown={handleGridKeyDown}
                    className="grid grid-cols-7 gap-0.5"
                  >
                    {cells.map((cell) => {
                      const isSelected = value === cell.iso
                      const isToday = todayIso === cell.iso
                      const isFocused = focusedIso === cell.iso

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          data-iso={cell.iso}
                          tabIndex={isFocused ? 0 : -1}
                          onClick={() => selectDate(cell.iso)}
                          aria-label={formatTriggerDate(cell.iso)}
                          aria-pressed={isSelected}
                          className={cn(
                            'inline-flex h-8 w-full items-center justify-center rounded-md text-xs font-medium transition-colors outline-none',
                            'focus-visible:ring-2 focus-visible:ring-ring',
                            isSelected
                              ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover'
                              : isToday
                                ? 'bg-primary-subtle font-semibold text-success ring-1 ring-success/40 hover:bg-primary-subtle/80 dark:text-primary dark:ring-primary/40'
                                : cell.inCurrentMonth
                                  ? 'text-foreground hover:bg-surface-secondary'
                                  : 'text-muted-foreground/45 hover:bg-surface-secondary/70 hover:text-muted-foreground',
                          )}
                        >
                          {cell.day}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border pt-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs font-medium text-success hover:text-success dark:text-primary dark:hover:text-primary"
                onClick={() => selectDate(todayIso)}
              >
                Today
              </Button>
              {view !== 'days' ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setView('days')}
                >
                  Back to dates
                </Button>
              ) : (
                clearable &&
                value && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      onChange('')
                      setOpen(false)
                    }}
                  >
                    Clear
                  </Button>
                )
              )}
            </div>
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      </DropdownMenuPrimitive.Root>

      {clearable && displayText && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear due date"
          className="absolute right-2 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
