import type { NoteReminder, StickyNoteRecord } from '@/features/notes/types/note'

export type NoteReminderStatus = 'none' | 'upcoming' | 'due' | 'overdue' | 'dismissed'

/** Window after the scheduled instant during which a reminder shows as "Due". */
export const NOTE_REMINDER_DUE_WINDOW_MS = 15 * 60 * 1000

/** Grace window distinguishing a live "due now" reminder from a missed reminder after reopen. */
export const NOTE_REMINDER_MISSED_AFTER_MS = 60 * 1000

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_24_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

let scheduleCounter = 0

export function generateScheduleId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rem-${crypto.randomUUID()}`
  }
  scheduleCounter += 1
  return `rem-${Date.now()}-${scheduleCounter}`
}

export function toLocalDateIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function toLocalTime24(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/**
 * Parses a local calendar date (`YYYY-MM-DD`) and 24-hour local time (`HH:mm`) into a Date
 * in the user's local timezone. Rejects invalid calendar dates (e.g. Feb 31) and detects
 * DST spring-forward non-existent local wall times.
 */
export function parseLocalDateTime(
  localDate: string,
  localTime: string,
): { ok: true; date: Date } | { ok: false; error: string } {
  const dateMatch = ISO_DATE_PATTERN.exec(localDate.trim())
  if (!dateMatch) {
    return { ok: false, error: 'Please select a valid reminder date.' }
  }
  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])

  const timeMatch = TIME_24_PATTERN.exec(localTime.trim())
  if (!timeMatch) {
    return { ok: false, error: 'Please select a valid reminder time.' }
  }
  const hour = Number(timeMatch[1])
  const minute = Number(timeMatch[2])

  const candidate = new Date(year, month - 1, day, hour, minute, 0, 0)
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return { ok: false, error: 'Selected calendar date does not exist.' }
  }

  // DST spring-forward gap check: local wall clock shifted automatically.
  if (candidate.getHours() !== hour || candidate.getMinutes() !== minute) {
    return {
      ok: false,
      error: 'Selected time falls in a daylight-saving transition. Please choose another time.',
    }
  }

  return { ok: true, date: candidate }
}

/**
 * Builds a validated future NoteReminder in canonical UTC ISO + preserved local wall time.
 */
export function buildNoteReminder(
  localDate: string,
  localTime: string,
  now: Date = new Date(),
  scheduleId: string = generateScheduleId(),
): { ok: true; reminder: NoteReminder } | { ok: false; error: string } {
  const parsed = parseLocalDateTime(localDate, localTime)
  if (!parsed.ok) return parsed

  if (parsed.date.getTime() <= now.getTime()) {
    return { ok: false, error: 'Please choose a reminder date and time in the future.' }
  }

  return {
    ok: true,
    reminder: {
      scheduledAt: parsed.date.toISOString(),
      localDate: localDate.trim(),
      localTime: localTime.trim(),
      scheduleId,
    },
  }
}

export function isValidNoteReminder(value: unknown): value is NoteReminder {
  if (!value || typeof value !== 'object') return false
  const rec = value as Record<string, unknown>
  if (
    typeof rec.scheduledAt !== 'string' ||
    Number.isNaN(Date.parse(rec.scheduledAt)) ||
    typeof rec.localDate !== 'string' ||
    !ISO_DATE_PATTERN.test(rec.localDate) ||
    typeof rec.localTime !== 'string' ||
    !TIME_24_PATTERN.test(rec.localTime) ||
    typeof rec.scheduleId !== 'string' ||
    rec.scheduleId.trim().length === 0
  ) {
    return false
  }
  if (
    rec.notifiedAt !== undefined &&
    (typeof rec.notifiedAt !== 'string' || Number.isNaN(Date.parse(rec.notifiedAt)))
  ) {
    return false
  }
  if (
    rec.dismissedAt !== undefined &&
    (typeof rec.dismissedAt !== 'string' || Number.isNaN(Date.parse(rec.dismissedAt)))
  ) {
    return false
  }
  return true
}

export function sanitizeNoteReminder(value: unknown): NoteReminder | undefined {
  if (!isValidNoteReminder(value)) return undefined
  return {
    scheduledAt: value.scheduledAt,
    localDate: value.localDate,
    localTime: value.localTime,
    scheduleId: value.scheduleId,
    ...(value.notifiedAt ? { notifiedAt: value.notifiedAt } : {}),
    ...(value.dismissedAt ? { dismissedAt: value.dismissedAt } : {}),
  }
}

export function getNoteReminderStatus(
  reminder: NoteReminder | undefined,
  nowMs: number = Date.now(),
): NoteReminderStatus {
  if (!reminder) return 'none'
  if (reminder.dismissedAt) return 'dismissed'
  const scheduledMs = Date.parse(reminder.scheduledAt)
  if (Number.isNaN(scheduledMs)) return 'none'
  if (nowMs < scheduledMs) return 'upcoming'
  if (nowMs < scheduledMs + NOTE_REMINDER_DUE_WINDOW_MS) return 'due'
  return 'overdue'
}

export function shouldTriggerReminderNotification(
  note: StickyNoteRecord,
  nowMs: number = Date.now(),
): boolean {
  const reminder = note.reminder
  if (!reminder) return false
  if (reminder.dismissedAt || reminder.notifiedAt) return false
  const scheduledMs = Date.parse(reminder.scheduledAt)
  if (Number.isNaN(scheduledMs)) return false
  return nowMs >= scheduledMs
}

export function isReminderMissed(reminder: NoteReminder, nowMs: number = Date.now()): boolean {
  const scheduledMs = Date.parse(reminder.scheduledAt)
  if (Number.isNaN(scheduledMs)) return false
  return nowMs - scheduledMs > NOTE_REMINDER_MISSED_AFTER_MS
}

export interface DueReminderEntry {
  note: StickyNoteRecord
  reminder: NoteReminder
  isMissed: boolean
}

/**
 * Finds all notes whose reminders are due or missed and have not yet been notified or dismissed.
 * Sorted oldest-first so users address the earliest missed reminder first.
 */
export function collectDueReminders(
  notes: readonly StickyNoteRecord[],
  nowMs: number = Date.now(),
): DueReminderEntry[] {
  const due: DueReminderEntry[] = []
  for (const note of notes) {
    if (!shouldTriggerReminderNotification(note, nowMs) || !note.reminder) continue
    due.push({
      note,
      reminder: note.reminder,
      isMissed: isReminderMissed(note.reminder, nowMs),
    })
  }
  due.sort((a, b) => Date.parse(a.reminder.scheduledAt) - Date.parse(b.reminder.scheduledAt))
  return due
}

export function formatReminderDateTime(reminder: NoteReminder, now: Date = new Date()): string {
  const scheduled = new Date(reminder.scheduledAt)
  if (Number.isNaN(scheduled.getTime())) return `${reminder.localDate} ${reminder.localTime}`

  const todayIso = toLocalDateIso(now)
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const tomorrowIso = toLocalDateIso(tomorrow)
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const yesterdayIso = toLocalDateIso(yesterday)

  const scheduledLocalIso = toLocalDateIso(scheduled)
  const timeLabel = scheduled.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })

  if (scheduledLocalIso === todayIso) return `Today, ${timeLabel}`
  if (scheduledLocalIso === tomorrowIso) return `Tomorrow, ${timeLabel}`
  if (scheduledLocalIso === yesterdayIso) return `Yesterday, ${timeLabel}`

  const sameYear = scheduled.getFullYear() === now.getFullYear()
  const dateLabel = scheduled.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
  return `${dateLabel}, ${timeLabel}`
}

export function getDefaultReminderDraft(now: Date = new Date()): {
  localDate: string
  localTime: string
} {
  // Default to next clean 5-minute mark at least 15 minutes from now.
  const target = new Date(now.getTime() + 15 * 60 * 1000)
  const minutes = target.getMinutes()
  const rounded = Math.ceil(minutes / 5) * 5
  target.setMinutes(rounded, 0, 0)
  return {
    localDate: toLocalDateIso(target),
    localTime: toLocalTime24(target),
  }
}

export interface QuickReminderPreset {
  id: string
  label: string
  localDate: string
  localTime: string
}

export function getQuickReminderPresets(now: Date = new Date()): QuickReminderPreset[] {
  const presets: QuickReminderPreset[] = []

  const in15 = new Date(now.getTime() + 15 * 60 * 1000)
  in15.setSeconds(0, 0)
  presets.push({
    id: 'in-15m',
    label: 'In 15m',
    localDate: toLocalDateIso(in15),
    localTime: toLocalTime24(in15),
  })

  const in1h = new Date(now.getTime() + 60 * 60 * 1000)
  in1h.setSeconds(0, 0)
  presets.push({
    id: 'in-1h',
    label: 'In 1h',
    localDate: toLocalDateIso(in1h),
    localTime: toLocalTime24(in1h),
  })

  const tomorrow9 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0)
  presets.push({
    id: 'tomorrow-9',
    label: 'Tomorrow 9 AM',
    localDate: toLocalDateIso(tomorrow9),
    localTime: toLocalTime24(tomorrow9),
  })

  return presets
}

export function countAttentionReminders(
  notes: readonly StickyNoteRecord[],
  nowMs: number = Date.now(),
): { due: number; overdue: number; upcoming: number } {
  let due = 0
  let overdue = 0
  let upcoming = 0
  for (const note of notes) {
    const status = getNoteReminderStatus(note.reminder, nowMs)
    if (status === 'due') due += 1
    else if (status === 'overdue') overdue += 1
    else if (status === 'upcoming') upcoming += 1
  }
  return { due, overdue, upcoming }
}
