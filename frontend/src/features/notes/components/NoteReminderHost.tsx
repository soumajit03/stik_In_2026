import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BellRing, Check, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  collectDueReminders,
  formatReminderDateTime,
  type DueReminderEntry,
} from '@/features/notes/utils/noteReminders'
import { noteService } from '@/services/noteService'
import { notificationAdapter } from '@/services/notificationAdapter'

const POLL_INTERVAL_MS = 10_000
const MAX_VISIBLE_ALERTS = 3

interface ActiveAlert {
  noteId: string
  scheduleId: string
  title: string
  preview: string
  scheduledLabel: string
  isMissed: boolean
}

function buildAlertFromEntry(entry: DueReminderEntry, now: Date): ActiveAlert {
  const displayTitle = entry.note.title || 'Untitled note'
  const preview = entry.note.content.trim().slice(0, 90)
  return {
    noteId: entry.note.id,
    scheduleId: entry.reminder.scheduleId,
    title: displayTitle,
    preview: preview || 'Scheduled note reminder',
    scheduledLabel: formatReminderDateTime(entry.reminder, now),
    isMissed: entry.isMissed,
  }
}

/**
 * Mounted once inside AppLayout so note reminders evaluate while StikIn is open
 * on any route, fire browser notifications when permitted (with graceful in-app
 * fallback), catch missed reminders on reopen, and never double-fire.
 */
export function NoteReminderHost() {
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState<ActiveAlert[]>([])

  const checkDueReminders = useCallback(() => {
    const now = new Date()
    const nowMs = now.getTime()
    const nowIso = now.toISOString()
    const notes = noteService.getNotes()
    const dueEntries = collectDueReminders(notes, nowMs)

    if (dueEntries.length === 0) return

    const newlyTriggered: ActiveAlert[] = []

    for (const entry of dueEntries) {
      // Idempotently mark notified BEFORE dispatching OS notification to prevent duplicates
      // across rapid focus/visibility events or multiple open browser tabs.
      const marked = noteService.markReminderNotified(
        entry.note.id,
        entry.reminder.scheduleId,
        nowIso,
      )
      if (!marked) continue

      const alert = buildAlertFromEntry(entry, now)
      newlyTriggered.push(alert)

      notificationAdapter.send(
        {
          noteId: alert.noteId,
          scheduleId: alert.scheduleId,
          title: alert.isMissed ? `Missed note reminder: ${alert.title}` : alert.title,
          body: alert.preview,
          isMissed: alert.isMissed,
          scheduledAt: entry.reminder.scheduledAt,
        },
        () => {
          navigate('/notes')
        },
      )
    }

    if (newlyTriggered.length > 0) {
      setAlerts((prev) => {
        const existingKeys = new Set(prev.map((a) => `${a.noteId}:${a.scheduleId}`))
        const additions = newlyTriggered.filter(
          (a) => !existingKeys.has(`${a.noteId}:${a.scheduleId}`),
        )
        return [...additions, ...prev]
      })
    }
  }, [navigate])

  useEffect(() => {
    // Immediate mount check catches missed reminders after reopening the app.
    const initialTimer = window.setTimeout(checkDueReminders, 0)

    const intervalId = window.setInterval(checkDueReminders, POLL_INTERVAL_MS)
    const unsubscribe = noteService.subscribe(checkDueReminders)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDueReminders()
      }
    }
    const handleFocus = () => checkDueReminders()

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleFocus)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(intervalId)
      unsubscribe()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleFocus)
    }
  }, [checkDueReminders])

  const handleDismiss = (alert: ActiveAlert) => {
    noteService.dismissReminder(alert.noteId, alert.scheduleId, new Date().toISOString())
    setAlerts((prev) =>
      prev.filter((a) => !(a.noteId === alert.noteId && a.scheduleId === alert.scheduleId)),
    )
  }

  const handleDismissAll = () => {
    const nowIso = new Date().toISOString()
    for (const alert of alerts) {
      noteService.dismissReminder(alert.noteId, alert.scheduleId, nowIso)
    }
    setAlerts([])
  }

  const handleOpenNotes = (alert: ActiveAlert) => {
    noteService.dismissReminder(alert.noteId, alert.scheduleId, new Date().toISOString())
    setAlerts((prev) =>
      prev.filter((a) => !(a.noteId === alert.noteId && a.scheduleId === alert.scheduleId)),
    )
    navigate('/notes')
  }

  if (alerts.length === 0) return null

  const visible = alerts.slice(0, MAX_VISIBLE_ALERTS)
  const hiddenCount = Math.max(0, alerts.length - visible.length)

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Note reminders"
      data-reminder-banner="true"
      className="pointer-events-none fixed right-3 bottom-3 z-50 flex max-h-[75dvh] w-[min(calc(100vw-1.5rem),22rem)] flex-col gap-2 overflow-y-auto sm:right-5 sm:bottom-5"
    >
      {visible.map((alert) => (
        <div
          key={`${alert.noteId}:${alert.scheduleId}`}
          data-reminder-alert={alert.noteId}
          className="pointer-events-auto rounded-xl border border-primary/40 bg-popover p-3 text-popover-foreground shadow-[var(--shadow-overlay)]"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-success dark:text-primary">
              <BellRing className="size-3.5" aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-success dark:text-primary">
                  {alert.isMissed ? 'Missed reminder' : 'Reminder due'}
                </span>
                <span className="text-[10px] text-muted-foreground">· {alert.scheduledLabel}</span>
              </div>
              <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{alert.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{alert.preview}</p>

              <div className="mt-2.5 flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleOpenNotes(alert)}
                  className="h-7 px-2.5 text-xs"
                >
                  Open Notes
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDismiss(alert)}
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Check className="size-3" aria-hidden="true" />
                  Dismiss
                </Button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDismiss(alert)}
              aria-label={`Dismiss reminder for "${alert.title}"`}
              className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}

      {(hiddenCount > 0 || alerts.length > 1) && (
        <div className="pointer-events-auto flex items-center justify-between rounded-lg border border-border bg-popover/95 px-3 py-1.5 text-xs shadow-[var(--shadow-xs)]">
          <span className="text-muted-foreground">
            {hiddenCount > 0 ? `+${hiddenCount} more reminders` : `${alerts.length} active alerts`}
          </span>
          <button
            type="button"
            onClick={handleDismissAll}
            className="font-medium text-success hover:underline dark:text-primary"
          >
            Dismiss all
          </button>
        </div>
      )}
    </aside>
  )
}
