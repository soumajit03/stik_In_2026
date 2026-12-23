import type {
  RecurrenceFrequency,
  TaskPriority,
  TaskRecord,
} from '@/features/dashboard/types/dashboard'
import { addCalendarDays, isValidIsoDate, toLocalIsoDate } from '@/services/taskSelectors'

const FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  bimonthly: 'Every 2 months',
  quarterly: 'Quarterly',
  quadrimester: 'Quadrimester',
  yearly: 'Yearly',
}

export const VALID_RECURRENCE_FREQUENCIES: ReadonlySet<string> = new Set(
  Object.keys(FREQUENCY_LABELS),
)

const MAX_MISSED_BACKFILL = 90

export interface SeriesControlState {
  disabled?: boolean
  skippedDates?: string[]
}

export type RecurrenceStateMap = Record<string, SeriesControlState>

export interface ReconcileActivityEvent {
  type: 'task_missed'
  description: string
  occurrenceId: string
}

export interface ReconcileResult {
  tasks: TaskRecord[]
  changed: boolean
  missedEvents: ReconcileActivityEvent[]
  createdCount: number
}

/**
 * Easy, Low, and Medium tasks expire into Missed history and advance.
 * High and Critical tasks carry forward until explicitly completed.
 */
export function isCarryForwardPriority(priority: TaskPriority): boolean {
  return priority === 'high' || priority === 'critical'
}

export function getRecurrenceLabel(frequency: RecurrenceFrequency | undefined): string {
  if (!frequency) return FREQUENCY_LABELS.none
  return FREQUENCY_LABELS[frequency] ?? FREQUENCY_LABELS.none
}

export function isRecurringTask(task: TaskRecord): boolean {
  return Boolean(
    task.recurrenceSeriesId && task.recurrenceFrequency && task.recurrenceFrequency !== 'none',
  )
}

export function getDeterministicOccurrenceId(seriesId: string, occurrenceDate: string): string {
  return `occ-${seriesId}-${occurrenceDate}`
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate()
}

/**
 * Adds `months` using local calendar math, clamping day-of-month to the target month's
 * last valid day while honoring `anchorDay` (e.g. Jan 31 -> Feb 28/29 -> Mar 31).
 */
export function addMonthsClamped(isoDate: string, months: number, anchorDay?: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const targetDay = anchorDay ?? day
  const totalMonths = year * 12 + (month - 1) + months
  const targetYear = Math.floor(totalMonths / 12)
  const targetMonth0 = ((totalMonths % 12) + 12) % 12
  const maxDay = getDaysInMonth(targetYear, targetMonth0)
  const clampedDay = Math.min(targetDay, maxDay)
  return `${targetYear}-${String(targetMonth0 + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
}

function parseIsoParts(isoDate: string): { year: number; month: number; day: number } {
  const [year, month, day] = isoDate.split('-').map(Number)
  return { year, month, day }
}

/**
 * Calculates the next local ISO scheduled date for a recurrence frequency.
 */
export function getNextOccurrenceDate(
  currentDate: string,
  frequency: RecurrenceFrequency,
  anchorDate?: string,
): string | null {
  if (frequency === 'none' || !isValidIsoDate(currentDate)) return null
  const { year, month, day } = parseIsoParts(currentDate)
  const baseDate = new Date(year, month - 1, day)
  const anchorDay =
    anchorDate && isValidIsoDate(anchorDate) ? parseIsoParts(anchorDate).day : undefined

  switch (frequency) {
    case 'daily':
      return addCalendarDays(baseDate, 1)
    case 'weekly':
      return addCalendarDays(baseDate, 7)
    case 'monthly':
      return addMonthsClamped(currentDate, 1, anchorDay)
    case 'bimonthly':
      return addMonthsClamped(currentDate, 2, anchorDay)
    case 'quarterly':
      return addMonthsClamped(currentDate, 3, anchorDay)
    case 'quadrimester':
      return addMonthsClamped(currentDate, 4, anchorDay)
    case 'yearly':
      return addMonthsClamped(currentDate, 12, anchorDay)
    default:
      return null
  }
}

function makeOccurrenceRecord(
  template: TaskRecord,
  seriesId: string,
  frequency: RecurrenceFrequency,
  anchorDate: string,
  occurrenceDate: string,
  nowIso: string,
  isMissed: boolean,
): TaskRecord {
  return {
    id: getDeterministicOccurrenceId(seriesId, occurrenceDate),
    title: template.title,
    description: template.description,
    category: template.category,
    priority: template.priority,
    tags: template.tags?.length ? [...template.tags] : undefined,
    dueDate: occurrenceDate,
    dueTime: template.dueTime,
    isCompleted: false,
    isMissed: isMissed || undefined,
    missedAt: isMissed ? nowIso : undefined,
    isTodayFocus: template.isTodayFocus,
    recurrenceFrequency: frequency,
    recurrenceSeriesId: seriesId,
    recurrenceAnchorDate: anchorDate,
    occurrenceDate,
    recurrenceEnabled: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
}

/**
 * Pure, idempotent recurrence reconciliation engine.
 *
 * Rules:
 * - Easy/Low/Medium: expired incomplete occurrences become Missed (history preserved);
 *   intermediate missed dates strictly before today are recorded as Missed (capped);
 *   a single next active occurrence is created when none is active.
 * - High/Critical: carry forward the existing incomplete occurrence (no Missed marking,
 *   no duplicates). Once completed, schedule the next date strictly after max(scheduled,
 *   completedLocalDate) so already-covered past days never generate duplicate obligations.
 */
export function reconcileRecurringTasks(
  inputTasks: readonly TaskRecord[],
  referenceDate: Date = new Date(),
  stateMap: RecurrenceStateMap = {},
): ReconcileResult {
  const todayIso = toLocalIsoDate(referenceDate)
  const nowIso = referenceDate.toISOString()

  let tasks = inputTasks.map((t) => ({ ...t }))
  let changed = false
  let createdCount = 0
  const missedEvents: ReconcileActivityEvent[] = []
  const existingIds = new Set(tasks.map((t) => t.id))

  // Group recurring occurrences by series ID
  const seriesMap = new Map<string, TaskRecord[]>()
  for (const task of tasks) {
    if (
      !task.recurrenceSeriesId ||
      !task.recurrenceFrequency ||
      task.recurrenceFrequency === 'none'
    ) {
      continue
    }
    const list = seriesMap.get(task.recurrenceSeriesId) ?? []
    list.push(task)
    seriesMap.set(task.recurrenceSeriesId, list)
  }

  for (const [seriesId, occurrences] of seriesMap.entries()) {
    const control = stateMap[seriesId]
    if (control?.disabled) continue

    const skippedDates = new Set(control?.skippedDates ?? [])

    // Sort chronologically by occurrenceDate / dueDate ascending
    const sorted = [...occurrences].sort((a, b) => {
      const da = a.occurrenceDate ?? a.dueDate ?? ''
      const db = b.occurrenceDate ?? b.dueDate ?? ''
      return da.localeCompare(db)
    })

    const latest = sorted[sorted.length - 1]
    if (latest.recurrenceEnabled === false) continue

    const frequency = latest.recurrenceFrequency
    if (!frequency || frequency === 'none') continue

    const anchorDate =
      latest.recurrenceAnchorDate && isValidIsoDate(latest.recurrenceAnchorDate)
        ? latest.recurrenceAnchorDate
        : (latest.occurrenceDate ?? latest.dueDate)
    if (!anchorDate || !isValidIsoDate(anchorDate)) continue

    const carryForward = isCarryForwardPriority(latest.priority)

    if (carryForward) {
      // High/Critical: keep existing incomplete occurrence pending/overdue; never duplicate.
      const hasActiveIncomplete = sorted.some((o) => !o.isCompleted && !o.isMissed)
      if (hasActiveIncomplete) continue

      // All occurrences are completed (or stopped/skipped): schedule next applicable date.
      const latestCompleted = [...sorted].reverse().find((o) => o.isCompleted)
      if (!latestCompleted) continue

      const startDate = latestCompleted.occurrenceDate ?? latestCompleted.dueDate ?? anchorDate
      const completedLocal =
        latestCompleted.completedAt &&
        !Number.isNaN(new Date(latestCompleted.completedAt).getTime())
          ? toLocalIsoDate(new Date(latestCompleted.completedAt))
          : todayIso
      const minThreshold = startDate >= completedLocal ? startDate : completedLocal

      let nextDate = getNextOccurrenceDate(startDate, frequency, anchorDate)
      let guard = 0
      while (nextDate && nextDate <= minThreshold && guard < MAX_MISSED_BACKFILL) {
        nextDate = getNextOccurrenceDate(nextDate, frequency, anchorDate)
        guard += 1
      }

      if (nextDate && !skippedDates.has(nextDate)) {
        const nextId = getDeterministicOccurrenceId(seriesId, nextDate)
        if (!existingIds.has(nextId)) {
          const alreadyExistsForDate = sorted.some(
            (o) => (o.occurrenceDate ?? o.dueDate) === nextDate,
          )
          if (!alreadyExistsForDate) {
            const newOcc = makeOccurrenceRecord(
              latest,
              seriesId,
              frequency,
              anchorDate,
              nextDate,
              nowIso,
              false,
            )
            tasks = [newOcc, ...tasks]
            existingIds.add(newOcc.id)
            createdCount += 1
            changed = true
          }
        }
      }
      continue
    }

    // Easy / Low / Medium: mark expired incomplete occurrences as Missed
    const existingDates = new Set<string>()
    for (let i = 0; i < tasks.length; i += 1) {
      const task = tasks[i]
      if (task.recurrenceSeriesId !== seriesId) continue
      const occDate = task.occurrenceDate ?? task.dueDate
      if (occDate) existingDates.add(occDate)

      if (
        !task.isCompleted &&
        !task.isMissed &&
        occDate &&
        isValidIsoDate(occDate) &&
        occDate < todayIso
      ) {
        tasks[i] = {
          ...task,
          isMissed: true,
          missedAt: nowIso,
          updatedAt: nowIso,
        }
        changed = true
        missedEvents.push({
          type: 'task_missed',
          description: `Missed "${task.title}" (scheduled ${occDate})`,
          occurrenceId: task.id,
        })
      }
    }

    // Check if an active incomplete occurrence already exists (e.g. today or future)
    const activeNow = tasks.some(
      (t) => t.recurrenceSeriesId === seriesId && !t.isCompleted && !t.isMissed,
    )
    if (activeNow) continue

    // Advance from the latest occurrence date to record intermediate missed dates (< today)
    // and create the single next active occurrence (>= today).
    const startDate = latest.occurrenceDate ?? latest.dueDate
    if (!startDate || !isValidIsoDate(startDate)) continue

    let candidate = getNextOccurrenceDate(startDate, frequency, anchorDate)
    let steps = 0

    while (candidate && candidate < todayIso && steps < MAX_MISSED_BACKFILL) {
      steps += 1
      const candId = getDeterministicOccurrenceId(seriesId, candidate)
      if (
        !existingDates.has(candidate) &&
        !existingIds.has(candId) &&
        !skippedDates.has(candidate)
      ) {
        const missedOcc = makeOccurrenceRecord(
          latest,
          seriesId,
          frequency,
          anchorDate,
          candidate,
          nowIso,
          true,
        )
        tasks = [missedOcc, ...tasks]
        existingIds.add(missedOcc.id)
        existingDates.add(candidate)
        createdCount += 1
        changed = true
        missedEvents.push({
          type: 'task_missed',
          description: `Missed "${missedOcc.title}" (scheduled ${candidate})`,
          occurrenceId: missedOcc.id,
        })
      }
      candidate = getNextOccurrenceDate(candidate, frequency, anchorDate)
    }

    if (candidate && !skippedDates.has(candidate)) {
      const nextId = getDeterministicOccurrenceId(seriesId, candidate)
      if (!existingDates.has(candidate) && !existingIds.has(nextId)) {
        const nextOcc = makeOccurrenceRecord(
          latest,
          seriesId,
          frequency,
          anchorDate,
          candidate,
          nowIso,
          false,
        )
        tasks = [nextOcc, ...tasks]
        existingIds.add(nextOcc.id)
        existingDates.add(candidate)
        createdCount += 1
        changed = true
      }
    }
  }

  return { tasks, changed, missedEvents, createdCount }
}
