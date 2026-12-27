import { useState, type ReactNode } from 'react'
import { Bell, BellOff, BellRing, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TimePicker } from '@/components/ui/time-picker'
import type { NoteReminder } from '@/features/notes/types/note'
import {
  buildNoteReminder,
  getDefaultReminderDraft,
  getQuickReminderPresets,
} from '@/features/notes/utils/noteReminders'
import {
  notificationAdapter,
  type NotificationPermissionState,
} from '@/services/notificationAdapter'

interface NoteReminderPopoverProps {
  noteTitle: string
  reminder?: NoteReminder
  trigger: ReactNode
  onSave: (reminder: NoteReminder) => void
  onRemove: () => void
}

export function NoteReminderPopover({
  noteTitle,
  reminder,
  trigger,
  onSave,
  onRemove,
}: NoteReminderPopoverProps) {
  const [open, setOpen] = useState(false)
  const [dateValue, setDateValue] = useState('')
  const [timeValue, setTimeValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    notificationAdapter.getPermission(),
  )

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      const defaults = getDefaultReminderDraft()
      setDateValue(reminder?.localDate ?? defaults.localDate)
      setTimeValue(reminder?.localTime ?? defaults.localTime)
      setError(null)
      setPermission(notificationAdapter.getPermission())
    }
    setOpen(nextOpen)
  }

  const handleRequestAlerts = async () => {
    const result = await notificationAdapter.requestPermission()
    setPermission(result)
  }

  const handleSave = () => {
    const result = buildNoteReminder(dateValue, timeValue)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    onSave(result.reminder)
    setOpen(false)
  }

  const handleRemove = () => {
    setError(null)
    onRemove()
    setOpen(false)
  }

  const presets = open ? getQuickReminderPresets() : []

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        collisionPadding={12}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-[min(calc(100vw-1.5rem),18.5rem)] overflow-y-auto p-3"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Bell className="size-3.5 shrink-0 text-success dark:text-primary" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-foreground">
              {reminder ? 'Edit reminder' : 'Set reminder'}
            </span>
          </div>

          {permission === 'default' && (
            <button
              type="button"
              onClick={handleRequestAlerts}
              className="shrink-0 rounded-md bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold text-success transition-colors outline-none hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring dark:text-primary"
            >
              Enable alerts
            </button>
          )}
          {permission === 'granted' && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-success dark:text-primary">
              <BellRing className="size-3" aria-hidden="true" />
              Alerts on
            </span>
          )}
          {permission === 'denied' && (
            <span
              title="Browser notifications are blocked; in-app alerts still appear while StikIn is open."
              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground"
            >
              <BellOff className="size-3" aria-hidden="true" />
              In-app only
            </span>
          )}
        </div>

        <p className="sr-only">Schedule a reminder for {noteTitle}</p>

        {/* Quick preset chips */}
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-reminder-preset={preset.id}
              onClick={() => {
                setDateValue(preset.localDate)
                setTimeValue(preset.localTime)
                setError(null)
              }}
              className="rounded-full border border-border bg-surface-secondary/50 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors outline-none hover:border-primary/50 hover:bg-primary-subtle hover:text-success focus-visible:ring-2 focus-visible:ring-ring dark:hover:text-primary"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2">
          <div>
            <label
              htmlFor="note-reminder-date"
              className="mb-1 block text-[11px] font-medium text-muted-foreground"
            >
              Date
            </label>
            <DatePicker
              id="note-reminder-date"
              value={dateValue}
              clearable={false}
              onChange={(next) => {
                setDateValue(next)
                if (error) setError(null)
              }}
            />
          </div>

          <div>
            <label
              htmlFor="note-reminder-time"
              className="mb-1 block text-[11px] font-medium text-muted-foreground"
            >
              Time
            </label>
            <TimePicker
              id="note-reminder-time"
              value={timeValue}
              clearable={false}
              onChange={(next) => {
                setTimeValue(next)
                if (error) setError(null)
              }}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            data-reminder-error="true"
            className="mt-2 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] leading-snug text-destructive"
          >
            {error}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          {reminder ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              aria-label={`Remove reminder for "${noteTitle}"`}
              className="h-7 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Remove
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              className="h-7 px-2.5 text-xs"
            >
              Cancel
            </Button>
            <Button type="button" size="sm" onClick={handleSave} className="h-7 px-2.5 text-xs">
              Save
            </Button>
          </div>
        </div>

        <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
          {permission === 'denied'
            ? 'Browser notifications are blocked. In-app alerts appear while StikIn is open.'
            : 'Alerts fire while StikIn is open in your browser.'}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
