import {
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Folder,
  GripHorizontal,
  Pencil,
  Pin,
  Trash2,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NoteColorPicker } from '@/features/notes/components/NoteColorPicker'
import { NoteReminderPopover } from '@/features/notes/components/NoteReminderPopover'
import { resolveNoteColor } from '@/features/notes/data/noteColors'
import {
  DEFAULT_NOTE_GROUP_ID,
  type NoteColorId,
  type NoteGroup,
  type NoteReminder,
  type StickyNoteRecord,
} from '@/features/notes/types/note'
import { formatReminderDateTime, getNoteReminderStatus } from '@/features/notes/utils/noteReminders'
import { cn } from '@/utils/cn'

export type NoteResizeEdge = 'e' | 's' | 'se'

interface NoteCardProps {
  note: StickyNoteRecord
  groups: readonly NoteGroup[]
  activeGroupId: string
  tabIndex?: number
  freeform?: boolean
  isDragging?: boolean
  isResizing?: boolean
  onEdit: (note: StickyNoteRecord) => void
  onDelete: (note: StickyNoteRecord) => void
  onTogglePin: (note: StickyNoteRecord) => void
  onColorChange: (note: StickyNoteRecord, color: NoteColorId) => void
  onMoveToGroup: (note: StickyNoteRecord, groupId: string) => void
  onSetReminder: (note: StickyNoteRecord, reminder: NoteReminder) => void
  onClearReminder: (note: StickyNoteRecord) => void
  nowMs: number
  onDragStart?: (note: StickyNoteRecord, event: ReactPointerEvent<HTMLElement>) => void
  onResizeStart?: (
    note: StickyNoteRecord,
    edge: NoteResizeEdge,
    event: ReactPointerEvent<HTMLElement>,
  ) => void
  onKeyboardResize?: (note: StickyNoteRecord, deltaW: number, deltaH: number) => void
}

function formatUpdatedDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Recently updated'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function NoteCard({
  note,
  groups,
  activeGroupId,
  tabIndex = 0,
  freeform = false,
  isDragging = false,
  isResizing = false,
  onEdit,
  onDelete,
  onTogglePin,
  onColorChange,
  onMoveToGroup,
  onSetReminder,
  onClearReminder,
  nowMs,
  onDragStart,
  onResizeStart,
  onKeyboardResize,
}: NoteCardProps) {
  const [groupMenuOpen, setGroupMenuOpen] = useState(false)

  const displayTitle = note.title || 'Untitled note'
  const isUntitled = !note.title
  const colorPreset = resolveNoteColor(note.color)
  const isPinned = Boolean(note.pinned)
  const currentGroup = groups.find((g) => g.id === activeGroupId)
  const showGroupName = activeGroupId !== DEFAULT_NOTE_GROUP_ID && Boolean(currentGroup)
  const reminderStatus = getNoteReminderStatus(note.reminder, nowMs)
  const reminderLabel = note.reminder ? formatReminderDateTime(note.reminder, new Date(nowMs)) : ''

  const handleResizeKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!onKeyboardResize) return
    const step = event.shiftKey ? 32 : 16
    if (event.key === 'ArrowRight' && freeform) {
      event.preventDefault()
      onKeyboardResize(note, step, 0)
    } else if (event.key === 'ArrowLeft' && freeform) {
      event.preventDefault()
      onKeyboardResize(note, -step, 0)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      onKeyboardResize(note, 0, step)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      onKeyboardResize(note, 0, -step)
    }
  }

  return (
    <article
      data-note-id={note.id}
      data-note-color={colorPreset.id}
      data-note-group={activeGroupId}
      data-note-pinned={isPinned ? 'true' : 'false'}
      data-dragging={isDragging ? 'true' : undefined}
      data-resizing={isResizing ? 'true' : undefined}
      style={{
        backgroundColor: colorPreset.surfaceVar,
        borderColor: isPinned ? 'var(--primary)' : colorPreset.borderVar,
      }}
      className={cn(
        'group relative flex h-full min-h-[148px] min-w-0 flex-col overflow-hidden rounded-xl border transition-[border-color,box-shadow,transform] duration-150',
        isPinned && 'ring-1 ring-primary/35',
        isDragging && 'scale-[1.01] shadow-[var(--shadow-overlay)] ring-2 ring-primary/50',
        isResizing && 'ring-2 ring-primary/45',
        !isDragging && !isResizing && 'shadow-[var(--shadow-xs)] hover:border-primary/55',
      )}
    >
      {/* Top sticky-note accent edge */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: isPinned ? 'var(--primary)' : colorPreset.accentVar }}
        className="h-1 w-full shrink-0 opacity-85 transition-opacity group-hover:opacity-100"
      />

      {/* Top interaction header: drag handle (desktop/tablet) + Pinned badge + Pin / Color */}
      <div
        data-drag-handle={freeform ? 'true' : undefined}
        onPointerDown={freeform && onDragStart ? (e) => onDragStart(note, e) : undefined}
        className={cn(
          'flex shrink-0 items-center justify-between gap-1.5 px-2.5 pt-1.5 pb-0.5 select-none',
          freeform && 'cursor-grab touch-none active:cursor-grabbing',
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {freeform && (
            <span
              aria-hidden="true"
              title="Drag to move note"
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition-colors group-hover:text-foreground/80"
            >
              <GripHorizontal className="size-3.5" />
            </span>
          )}
          {isPinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success dark:text-primary">
              <Pin className="size-2.5 fill-current" aria-hidden="true" />
              Pinned
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            tabIndex={tabIndex}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onTogglePin(note)
            }}
            aria-pressed={isPinned}
            aria-label={isPinned ? `Unpin "${displayTitle}"` : `Pin "${displayTitle}"`}
            title={isPinned ? 'Unpin note' : 'Pin note to top'}
            className={cn(
              'size-8 hover:bg-foreground/8 sm:size-7',
              isPinned
                ? 'text-success dark:text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Pin
              className={cn('size-3.5 transition-transform', isPinned && 'rotate-45 fill-current')}
              aria-hidden="true"
            />
          </Button>

          <NoteReminderPopover
            noteTitle={displayTitle}
            reminder={note.reminder}
            onSave={(reminder) => onSetReminder(note, reminder)}
            onRemove={() => onClearReminder(note)}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                tabIndex={tabIndex}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                aria-label={
                  note.reminder
                    ? `Edit reminder for "${displayTitle}" (${reminderLabel})`
                    : `Set reminder for "${displayTitle}"`
                }
                title={note.reminder ? `Reminder: ${reminderLabel}` : 'Set reminder'}
                className={cn(
                  'size-8 hover:bg-foreground/8 sm:size-7',
                  reminderStatus === 'overdue'
                    ? 'text-destructive hover:text-destructive'
                    : reminderStatus === 'due'
                      ? 'text-success dark:text-primary'
                      : reminderStatus === 'upcoming'
                        ? 'text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {reminderStatus === 'due' || reminderStatus === 'overdue' ? (
                  <BellRing className="size-3.5" aria-hidden="true" />
                ) : reminderStatus === 'dismissed' ? (
                  <BellOff className="size-3.5" aria-hidden="true" />
                ) : (
                  <Bell className="size-3.5" aria-hidden="true" />
                )}
              </Button>
            }
          />

          <NoteColorPicker
            noteTitle={displayTitle}
            activeColor={colorPreset.id}
            tabIndex={tabIndex}
            onSelectColor={(color) => onColorChange(note, color)}
          />
        </div>
      </div>

      {/* Scrollable note content area — prevents clipping at small resized heights */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-1.5">
        {note.reminder && reminderStatus !== 'none' && (
          <div className="mb-1.5">
            <span
              data-reminder-status={reminderStatus}
              role={reminderStatus === 'overdue' || reminderStatus === 'due' ? 'status' : undefined}
              title={
                reminderStatus === 'overdue'
                  ? `Overdue reminder (${reminderLabel})`
                  : reminderStatus === 'due'
                    ? `Reminder due (${reminderLabel})`
                    : reminderStatus === 'dismissed'
                      ? `Dismissed reminder (${reminderLabel})`
                      : `Scheduled reminder (${reminderLabel})`
              }
              className={cn(
                'inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                reminderStatus === 'overdue' &&
                  'bg-destructive/12 text-destructive ring-1 ring-destructive/30',
                reminderStatus === 'due' &&
                  'bg-primary-subtle font-semibold text-success ring-1 ring-primary/40 dark:text-primary',
                reminderStatus === 'upcoming' && 'bg-foreground/6 text-muted-foreground',
                reminderStatus === 'dismissed' &&
                  'bg-foreground/5 text-muted-foreground/75 line-through',
              )}
            >
              {reminderStatus === 'due' || reminderStatus === 'overdue' ? (
                <BellRing className="size-2.5 shrink-0" aria-hidden="true" />
              ) : reminderStatus === 'dismissed' ? (
                <BellOff className="size-2.5 shrink-0" aria-hidden="true" />
              ) : (
                <Bell className="size-2.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {reminderStatus === 'overdue'
                  ? `Overdue · ${reminderLabel}`
                  : reminderStatus === 'due'
                    ? `Due · ${reminderLabel}`
                    : reminderLabel}
              </span>
            </span>
          </div>
        )}

        <button
          type="button"
          tabIndex={tabIndex}
          onClick={() => onEdit(note)}
          aria-label={`Edit note "${displayTitle}"`}
          className="flex w-full flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <h3
            title={displayTitle}
            className={
              isUntitled
                ? 'break-words text-sm font-medium italic text-muted-foreground'
                : 'break-words text-sm font-semibold leading-snug text-foreground'
            }
          >
            {displayTitle}
          </h3>

          <p className="min-w-0 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {note.content || 'No additional content.'}
          </p>
        </button>
      </div>

      {/* Footer: group move control + timestamp + Edit / Delete controls (never trigger drag) */}
      <div
        className={cn(
          'flex shrink-0 items-center justify-between gap-1.5 border-t border-border/70 px-2.5 py-1.5',
          onResizeStart && 'pr-8 sm:pr-6',
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <DropdownMenu open={groupMenuOpen} onOpenChange={setGroupMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                tabIndex={tabIndex}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Move "${displayTitle}" to group (currently ${currentGroup?.name ?? 'General'})`}
                title={`Group: ${currentGroup?.name ?? 'General'}`}
                className={cn(
                  'inline-flex h-6 max-w-[100px] shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring',
                  showGroupName
                    ? 'bg-foreground/6 text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Folder className="size-3 shrink-0" aria-hidden="true" />
                {showGroupName && <span className="truncate">{currentGroup?.name}</span>}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={6}
              collisionPadding={12}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="min-w-[160px]"
            >
              <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Move to group
              </DropdownMenuLabel>
              {groups.map((group) => {
                const selected = group.id === activeGroupId
                return (
                  <DropdownMenuItem
                    key={group.id}
                    data-move-group-option={group.id}
                    onSelect={() => {
                      onMoveToGroup(note, group.id)
                      setGroupMenuOpen(false)
                    }}
                    className="justify-between gap-2 text-xs"
                  >
                    <span className="truncate">{group.name}</span>
                    {selected && (
                      <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    )}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="type-meta truncate">{formatUpdatedDate(note.updatedAt)}</span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            tabIndex={tabIndex}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onEdit(note)
            }}
            aria-label={`Edit "${displayTitle}"`}
            className="size-8 text-muted-foreground hover:bg-foreground/8 hover:text-foreground sm:size-7"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            tabIndex={tabIndex}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onDelete(note)
            }}
            aria-label={`Delete "${displayTitle}"`}
            className="size-8 text-muted-foreground hover:bg-destructive/12 hover:text-destructive sm:size-7"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Right-edge width resize handle (desktop/tablet freeform mode) */}
      {freeform && onResizeStart && (
        <div
          aria-hidden="true"
          data-resize-handle="e"
          onPointerDown={(e) => {
            e.stopPropagation()
            onResizeStart(note, 'e', e)
          }}
          className="absolute top-8 right-0 bottom-6 w-2 cursor-ew-resize touch-none"
        />
      )}

      {/* Bottom-edge height resize handle */}
      {onResizeStart && (
        <div
          aria-hidden="true"
          data-resize-handle="s"
          onPointerDown={(e) => {
            e.stopPropagation()
            onResizeStart(note, 's', e)
          }}
          className="absolute right-6 bottom-0 left-3 h-2 cursor-ns-resize touch-none"
        />
      )}

      {/* Bottom-right corner resize grip (width + height on desktop/tablet; height on narrow mobile) */}
      {onResizeStart && (
        <button
          type="button"
          tabIndex={tabIndex}
          data-resize-handle="se"
          aria-roledescription="resize handle"
          aria-label={
            freeform
              ? `Resize "${displayTitle}" width and height`
              : `Resize "${displayTitle}" height`
          }
          title={freeform ? 'Drag to resize note (Arrow keys supported)' : 'Drag to resize height'}
          onPointerDown={(e) => {
            e.stopPropagation()
            onResizeStart(note, freeform ? 'se' : 's', e)
          }}
          onKeyDown={handleResizeKeyDown}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute right-0.5 bottom-0.5 flex size-7 touch-none items-end justify-end rounded-br-lg p-1 text-muted-foreground/65 transition-colors outline-none hover:text-primary focus-visible:text-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:size-6',
            freeform ? 'cursor-nwse-resize' : 'cursor-ns-resize',
          )}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none"
          >
            <path
              d="M9 1.5L1.5 9M9 5.5L5.5 9"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </article>
  )
}
