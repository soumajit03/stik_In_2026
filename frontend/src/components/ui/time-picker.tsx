import * as React from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { Clock3, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/utils/cn'

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
const MINUTES_5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const

const TIME_24_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

interface TimeParts12 {
  hour12: number
  minute: number
  period: 'AM' | 'PM'
}

function parse24To12(value: string): TimeParts12 | null {
  const match = TIME_24_PATTERN.exec(value.trim())
  if (!match) return null
  const hour24 = Number(match[1])
  const minute = Number(match[2])
  const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM'
  const hour12 = hour24 % 12 || 12
  return { hour12, minute, period }
}

function format12To24(parts: TimeParts12): string {
  let hour24 = parts.hour12 % 12
  if (parts.period === 'PM') hour24 += 12
  return `${String(hour24).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`
}

function format12Display(parts: TimeParts12): string {
  return `${parts.hour12}:${String(parts.minute).padStart(2, '0')} ${parts.period}`
}

export interface TimePickerProps {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
}

export function TimePicker({
  id,
  value,
  onChange,
  placeholder = 'Select time',
  disabled = false,
  clearable = true,
  className,
}: TimePickerProps) {
  const [open, setOpen] = React.useState(false)
  const parsed = React.useMemo(() => parse24To12(value), [value])
  const [draft, setDraft] = React.useState<TimeParts12>(
    () => parsed ?? { hour12: 9, minute: 0, period: 'AM' },
  )

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft(parsed ?? { hour12: 9, minute: 0, period: 'AM' })
    }
    setOpen(nextOpen)
  }

  const commit = (next: TimeParts12) => {
    setDraft(next)
    onChange(format12To24(next))
  }

  const displayText = parsed ? format12Display(parsed) : ''

  return (
    <div className={cn('relative flex items-center', className)}>
      <DropdownMenuPrimitive.Root open={open} onOpenChange={handleOpenChange}>
        <DropdownMenuPrimitive.Trigger asChild disabled={disabled}>
          <button
            id={id}
            type="button"
            disabled={disabled}
            data-slot="time-picker-trigger"
            className={cn(
              'flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-surface px-3 py-2 text-left text-sm text-foreground transition-colors outline-none',
              clearable && displayText && 'pr-9',
              'hover:border-muted-foreground/50 hover:bg-surface-secondary/35',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
              'data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring/25',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            <Clock3 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span
              className={cn('min-w-0 flex-1 truncate', !displayText && 'text-muted-foreground')}
            >
              {displayText || placeholder}
            </span>
          </button>
        </DropdownMenuPrimitive.Trigger>

        <DropdownMenuPrimitive.Portal>
          <DropdownMenuPrimitive.Content
            align="start"
            sideOffset={6}
            collisionPadding={12}
            onEscapeKeyDown={(event) => {
              event.stopPropagation()
            }}
            className={cn(
              'z-[60] w-[min(calc(100vw-1.5rem),18.5rem)] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-[var(--shadow-overlay)] outline-none',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            )}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <span className="text-xs font-medium text-muted-foreground">Selected time</span>
              <span className="rounded-md bg-primary-subtle px-2 py-0.5 text-sm font-semibold tabular-nums text-success dark:text-primary">
                {format12Display(draft)}
              </span>
            </div>

            <div className="grid gap-3">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Hour
                </p>
                <div className="grid grid-cols-6 gap-1">
                  {HOURS_12.map((hour) => {
                    const active = draft.hour12 === hour
                    return (
                      <button
                        key={hour}
                        type="button"
                        onClick={() => commit({ ...draft, hour12: hour })}
                        aria-pressed={active}
                        aria-label={`Hour ${hour}`}
                        className={cn(
                          'inline-flex h-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors outline-none',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          active
                            ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover'
                            : 'text-foreground hover:bg-surface-secondary',
                        )}
                      >
                        {hour}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Minute
                </p>
                <div className="grid grid-cols-6 gap-1">
                  {MINUTES_5.map((minute) => {
                    const active = draft.minute === minute
                    return (
                      <button
                        key={minute}
                        type="button"
                        onClick={() => commit({ ...draft, minute })}
                        aria-pressed={active}
                        aria-label={`Minute ${String(minute).padStart(2, '0')}`}
                        className={cn(
                          'inline-flex h-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors outline-none',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          active
                            ? 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover'
                            : 'text-foreground hover:bg-surface-secondary',
                        )}
                      >
                        {String(minute).padStart(2, '0')}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-border bg-surface-secondary/60 p-0.5">
                  {(['AM', 'PM'] as const).map((period) => {
                    const active = draft.period === period
                    return (
                      <button
                        key={period}
                        type="button"
                        onClick={() => commit({ ...draft, period })}
                        aria-pressed={active}
                        className={cn(
                          'inline-flex h-7 items-center justify-center rounded-md px-3 text-xs font-semibold transition-colors outline-none',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          active
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {period}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center gap-1">
                  {clearable && value && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        onChange('')
                        setOpen(false)
                      }}
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3 text-xs"
                    onClick={() => {
                      onChange(format12To24(draft))
                      setOpen(false)
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      </DropdownMenuPrimitive.Root>

      {clearable && displayText && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear due time"
          className="absolute right-2 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
