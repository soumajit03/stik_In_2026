import type { TaskPriority, TaskRecord, TaskStatus } from '@/features/dashboard/types/dashboard'
import { addCalendarDays, isValidIsoDate, toLocalIsoDate } from '@/services/taskSelectors'

export type CalendarViewMode = 'month' | 'week' | 'day'

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

export interface CalendarCellDate {
  iso: string
  day: number
  inCurrentMonth: boolean
  isToday: boolean
}

export interface TimedCalendarEntry {
  task: TaskRecord
  minutes: number
  hour: number
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  easy: 4,
}

const TIME_24_REGEX = /^([01]?\d|2[0-3]):([0-5]\d)$/
const TIME_12_REGEX = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i

export function parseLocalDate(isoDate: string): Date | null {
  if (!isValidIsoDate(isoDate)) return null
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Parses both 24-hour ("14:30") and 12-hour ("2:30 PM") strings into minutes
 * since midnight (0..1439). Returns null when missing or invalid.
 */
export function parseTimeToMinutes(dueTime?: string): number | null {
  if (!dueTime) return null
  const trimmed = dueTime.trim()
  if (!trimmed) return null

  const match24 = TIME_24_REGEX.exec(trimmed)
  if (match24) {
    return Number(match24[1]) * 60 + Number(match24[2])
  }

  const match12 = TIME_12_REGEX.exec(trimmed)
  if (match12) {
    let hour = Number(match12[1])
    const minute = Number(match12[2])
    const period = match12[3].toUpperCase()
    if (hour < 1 || hour > 12) return null
    if (period === 'AM' && hour === 12) hour = 0
    if (period === 'PM' && hour !== 12) hour += 12
    return hour * 60 + minute
  }

  return null
}

export function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24
  if (normalized === 0) return '12 AM'
  if (normalized === 12) return '12 PM'
  if (normalized < 12) return `${normalized} AM`
  return `${normalized - 12} PM`
}

/**
 * Builds a Sunday–Saturday month grid of 35 or 42 local ISO cells without UTC shifts.
 */
export function getMonthGridDates(
  anchorIso: string,
  todayIso: string = toLocalIsoDate(),
): CalendarCellDate[] {
  const anchor = parseLocalDate(anchorIso) ?? parseLocalDate(todayIso)!
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  const firstOfMonth = new Date(year, month, 1)
  const lastOfMonth = new Date(year, month + 1, 0)
  const startOffset = firstOfMonth.getDay()
  const daysInMonth = lastOfMonth.getDate()
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7

  const cells: CalendarCellDate[] = []
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(year, month, 1 - startOffset + i)
    const iso = toLocalIsoDate(cellDate)
    cells.push({
      iso,
      day: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month,
      isToday: iso === todayIso,
    })
  }
  return cells
}

/**
 * Returns 7 consecutive local ISO dates (Sunday through Saturday) containing `anchorIso`.
 */
export function getWeekDates(anchorIso: string): string[] {
  const anchor = parseLocalDate(anchorIso) ?? new Date()
  const start = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - anchor.getDay(),
  )
  return Array.from({ length: 7 }, (_, idx) => addCalendarDays(start, idx))
}

/**
 * Navigates forward/backward by month (clamped to target month's last valid day),
 * week (7 days), or day (1 day) using pure local calendar arithmetic.
 */
export function shiftCalendarAnchor(
  anchorIso: string,
  mode: CalendarViewMode,
  delta: number,
): string {
  const anchor = parseLocalDate(anchorIso) ?? new Date()
  if (mode === 'day') {
    return addCalendarDays(anchor, delta)
  }
  if (mode === 'week') {
    return addCalendarDays(anchor, delta * 7)
  }

  // Month shift with day-of-month clamping (e.g., Jan 31 + 1 month -> Feb 28/29).
  const targetTotalMonths = anchor.getFullYear() * 12 + anchor.getMonth() + delta
  const targetYear = Math.floor(targetTotalMonths / 12)
  const targetMonth = ((targetTotalMonths % 12) + 12) % 12
  const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate()
  const clampedDay = Math.min(anchor.getDate(), maxDay)
  return toLocalIsoDate(new Date(targetYear, targetMonth, clampedDay))
}

export function formatCalendarHeading(anchorIso: string, mode: CalendarViewMode): string {
  const anchor = parseLocalDate(anchorIso) ?? new Date()
  if (mode === 'month') {
    return anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }
  if (mode === 'day') {
    return anchor.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const week = getWeekDates(anchorIso)
  const start = parseLocalDate(week[0])!
  const end = parseLocalDate(week[6])!
  const sameYear = start.getFullYear() === end.getFullYear()
  const sameMonth = sameYear && start.getMonth() === end.getMonth()

  if (sameMonth) {
    return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`
  }
  if (sameYear) {
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${end.getFullYear()}`
  }
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

export function formatShortDateLabel(isoDate: string): string {
  const date = parseLocalDate(isoDate)
  if (!date) return isoDate
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

/**
 * Groups tasks with valid local due dates by YYYY-MM-DD (excluding undated tasks
 * and deduplicating by task ID so recurring occurrences are never doubled).
 */
export function groupTasksByDate(tasks: readonly TaskRecord[]): Map<string, TaskRecord[]> {
  const map = new Map<string, TaskRecord[]>()
  const seenIds = new Set<string>()

  for (const task of tasks) {
    if (!isValidIsoDate(task.dueDate)) continue
    if (seenIds.has(task.id)) continue
    seenIds.add(task.id)
    const list = map.get(task.dueDate) ?? []
    list.push(task)
    map.set(task.dueDate, list)
  }

  for (const [iso, list] of map.entries()) {
    list.sort((a, b) => {
      const timeA = parseTimeToMinutes(a.dueTime)
      const timeB = parseTimeToMinutes(b.dueTime)
      // All-day tasks appear first, then timed tasks chronologically.
      if (timeA === null && timeB !== null) return -1
      if (timeA !== null && timeB === null) return 1
      if (timeA !== null && timeB !== null && timeA !== timeB) return timeA - timeB

      const prioDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      if (prioDiff !== 0) return prioDiff

      const titleDiff = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
      if (titleDiff !== 0) return titleDiff
      return a.id.localeCompare(b.id)
    })
    map.set(iso, list)
  }

  return map
}

export function countUndatedTasks(tasks: readonly TaskRecord[]): number {
  let count = 0
  for (const task of tasks) {
    if (!isValidIsoDate(task.dueDate)) count += 1
  }
  return count
}

export function splitDayTasks(dayTasks: readonly TaskRecord[]): {
  allDay: TaskRecord[]
  timed: TimedCalendarEntry[]
} {
  const allDay: TaskRecord[] = []
  const timed: TimedCalendarEntry[] = []

  for (const task of dayTasks) {
    const minutes = parseTimeToMinutes(task.dueTime)
    if (minutes === null) {
      allDay.push(task)
    } else {
      timed.push({ task, minutes, hour: Math.floor(minutes / 60) })
    }
  }

  timed.sort((a, b) => {
    if (a.minutes !== b.minutes) return a.minutes - b.minutes
    const prioDiff = PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority]
    if (prioDiff !== 0) return prioDiff
    return a.task.title.localeCompare(b.task.title, undefined, { sensitivity: 'base' })
  })

  return { allDay, timed }
}

/**
 * Returns visible hour rows for the weekly grid, defaulting to 6 AM–10 PM and
 * expanding automatically so timed tasks outside that window are never hidden.
 */
export function getVisibleWeekHours(
  weekDates: readonly string[],
  tasksByDate: Map<string, TaskRecord[]>,
): number[] {
  let startHour = 6
  let endHour = 22

  for (const iso of weekDates) {
    const dayTasks = tasksByDate.get(iso)
    if (!dayTasks) continue
    for (const task of dayTasks) {
      const minutes = parseTimeToMinutes(task.dueTime)
      if (minutes === null) continue
      const hour = Math.floor(minutes / 60)
      if (hour < startHour) startHour = hour
      if (hour > endHour) endHour = hour
    }
  }

  return Array.from({ length: endHour - startHour + 1 }, (_, idx) => startHour + idx)
}

export const CALENDAR_STATUS_STYLES: Record<
  TaskStatus,
  { container: string; dot: string; label: string }
> = {
  overdue: {
    container: 'border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive/15',
    dot: 'bg-destructive',
    label: 'Overdue',
  },
  completed: {
    container:
      'border-success/25 bg-primary-subtle/70 text-muted-foreground hover:bg-primary-subtle',
    dot: 'bg-success',
    label: 'Completed',
  },
  missed: {
    container: 'border-warning/30 bg-warning/10 text-warning hover:bg-warning/15',
    dot: 'bg-warning',
    label: 'Missed',
  },
  pending: {
    container:
      'border-border bg-surface text-foreground hover:border-muted-foreground/40 hover:bg-surface-secondary/70',
    dot: 'bg-muted-foreground',
    label: 'Pending',
  },
}
