import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { NoteCard, type NoteResizeEdge } from '@/features/notes/components/NoteCard'
import type {
  NoteColorId,
  NoteGroup,
  NoteReminder,
  StickyNoteLayout,
  StickyNoteRecord,
} from '@/features/notes/types/note'
import { resolveNoteGroupId } from '@/features/notes/utils/noteGroups'
import {
  CANVAS_FREEFORM_MIN_WIDTH,
  DEFAULT_NOTE_HEIGHT,
  MIN_NOTE_HEIGHT,
  MIN_NOTE_WIDTH,
  clampNoteLayout,
  computeAutoGridLayouts,
  computeCanvasHeight,
  resolveCanvasLayouts,
  sortNotesPinnedFirst,
} from '@/features/notes/utils/noteLayout'

interface NoteCanvasProps {
  notes: readonly StickyNoteRecord[]
  groups: readonly NoteGroup[]
  expanded: boolean
  isFiltered?: boolean
  onEditNote: (note: StickyNoteRecord) => void
  onDeleteNote: (note: StickyNoteRecord) => void
  onTogglePin: (note: StickyNoteRecord) => void
  onColorChange: (note: StickyNoteRecord, color: NoteColorId) => void
  onMoveToGroup: (note: StickyNoteRecord, groupId: string) => void
  onSetReminder: (note: StickyNoteRecord, reminder: NoteReminder) => void
  onClearReminder: (note: StickyNoteRecord) => void
  nowMs: number
  onCommitLayout: (noteId: string, layout: StickyNoteLayout) => void
}

type InteractionState =
  | {
      kind: 'drag'
      noteId: string
      pointerId: number
      startClientX: number
      startClientY: number
      originLayout: StickyNoteLayout
      engaged: boolean
    }
  | {
      kind: 'resize'
      noteId: string
      edge: NoteResizeEdge
      pointerId: number
      startClientX: number
      startClientY: number
      originLayout: StickyNoteLayout
    }

const DRAG_THRESHOLD_PX = 4

export function NoteCanvas({
  notes,
  groups,
  expanded,
  isFiltered = false,
  onEditNote,
  onDeleteNote,
  onTogglePin,
  onColorChange,
  onMoveToGroup,
  onSetReminder,
  onClearReminder,
  nowMs,
  onCommitLayout,
}: NoteCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [interaction, setInteraction] = useState<InteractionState | null>(null)
  const [draftLayout, setDraftLayout] = useState<{
    noteId: string
    layout: StickyNoteLayout
  } | null>(null)
  const suppressClickNoteRef = useRef<string | null>(null)
  const lastDragMovedRef = useRef(false)
  const interactionRef = useRef<InteractionState | null>(null)
  const draftLayoutRef = useRef<{ noteId: string; layout: StickyNoteLayout } | null>(null)

  const validGroupIds = useMemo(() => new Set(groups.map((g) => g.id)), [groups])

  useEffect(() => {
    interactionRef.current = interaction
  }, [interaction])

  useEffect(() => {
    draftLayoutRef.current = draftLayout
  }, [draftLayout])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const measure = () => {
      const next = Math.round(el.getBoundingClientRect().width)
      if (next > 0) setContainerWidth(next)
    }

    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }

    const observer = new ResizeObserver(() => measure())
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded])

  const orderedNotes = useMemo(() => sortNotesPinnedFirst(notes), [notes])
  const isFreeform = containerWidth >= CANVAS_FREEFORM_MIN_WIDTH
  const allowFreeformDrag = isFreeform && !isFiltered

  const resolvedLayouts = useMemo(() => {
    if (!isFreeform || containerWidth === 0) return {}
    // When filtered, neatly flow visible results without overwriting saved desktop coordinates.
    if (isFiltered) return computeAutoGridLayouts(orderedNotes, containerWidth)
    return resolveCanvasLayouts(orderedNotes, containerWidth)
  }, [orderedNotes, containerWidth, isFreeform, isFiltered])

  const activeLayouts = useMemo(() => {
    if (!draftLayout) return resolvedLayouts
    return { ...resolvedLayouts, [draftLayout.noteId]: draftLayout.layout }
  }, [resolvedLayouts, draftLayout])

  const canvasHeight = useMemo(() => {
    if (!isFreeform) return undefined
    return computeCanvasHeight(orderedNotes, activeLayouts)
  }, [orderedNotes, activeLayouts, isFreeform])

  useEffect(() => {
    if (!interaction) return

    const handleMove = (event: PointerEvent) => {
      const current = interactionRef.current
      if (!current || event.pointerId !== current.pointerId) return

      const dx = event.clientX - current.startClientX
      const dy = event.clientY - current.startClientY

      if (current.kind === 'drag') {
        if (!current.engaged && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
          return
        }
        if (!current.engaged) {
          const nextInteraction: InteractionState = { ...current, engaged: true }
          interactionRef.current = nextInteraction
          setInteraction(nextInteraction)
          lastDragMovedRef.current = true
        }
        const nextLayout = clampNoteLayout(
          {
            ...current.originLayout,
            x: current.originLayout.x + dx,
            y: current.originLayout.y + dy,
          },
          containerWidth,
        )
        const nextDraft = { noteId: current.noteId, layout: nextLayout }
        draftLayoutRef.current = nextDraft
        setDraftLayout(nextDraft)
        return
      }

      let nextW = current.originLayout.width
      let nextH = current.originLayout.height

      if (current.edge === 'e' || current.edge === 'se') {
        nextW = Math.min(
          Math.max(current.originLayout.width + dx, MIN_NOTE_WIDTH),
          Math.max(MIN_NOTE_WIDTH, containerWidth - current.originLayout.x),
        )
      }
      if (current.edge === 's' || current.edge === 'se') {
        nextH = Math.max(current.originLayout.height + dy, MIN_NOTE_HEIGHT)
      }

      const nextLayout = isFreeform
        ? clampNoteLayout(
            {
              ...current.originLayout,
              width: nextW,
              height: nextH,
            },
            containerWidth,
          )
        : {
            ...current.originLayout,
            height: Math.round(nextH),
          }

      const nextDraft = { noteId: current.noteId, layout: nextLayout }
      draftLayoutRef.current = nextDraft
      setDraftLayout(nextDraft)
    }

    const handleEnd = (event: PointerEvent) => {
      const current = interactionRef.current
      if (!current || event.pointerId !== current.pointerId) return

      const pending = draftLayoutRef.current
      if (pending && pending.noteId === current.noteId) {
        onCommitLayout(current.noteId, pending.layout)
        if (current.kind === 'drag' && lastDragMovedRef.current) {
          suppressClickNoteRef.current = current.noteId
          window.setTimeout(() => {
            if (suppressClickNoteRef.current === current.noteId) {
              suppressClickNoteRef.current = null
            }
          }, 80)
        }
      }

      lastDragMovedRef.current = false
      interactionRef.current = null
      draftLayoutRef.current = null
      setInteraction(null)
      setDraftLayout(null)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleEnd)
    window.addEventListener('pointercancel', handleEnd)

    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleEnd)
      window.removeEventListener('pointercancel', handleEnd)
    }
  }, [interaction, containerWidth, isFreeform, onCommitLayout])

  const getOriginLayout = (note: StickyNoteRecord): StickyNoteLayout => {
    if (isFreeform && activeLayouts[note.id]) {
      return activeLayouts[note.id]
    }
    return (
      note.layout ?? {
        x: 0,
        y: 0,
        width: Math.max(MIN_NOTE_WIDTH, containerWidth || 280),
        height: DEFAULT_NOTE_HEIGHT,
      }
    )
  }

  const handleDragStart = (note: StickyNoteRecord, event: ReactPointerEvent<HTMLElement>) => {
    if (!allowFreeformDrag) return
    if (event.button !== 0 && event.pointerType === 'mouse') return
    event.preventDefault()

    const originLayout = getOriginLayout(note)
    lastDragMovedRef.current = false
    const next: InteractionState = {
      kind: 'drag',
      noteId: note.id,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originLayout,
      engaged: false,
    }
    interactionRef.current = next
    setInteraction(next)
  }

  const handleResizeStart = (
    note: StickyNoteRecord,
    edge: NoteResizeEdge,
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    event.preventDefault()

    const originLayout = getOriginLayout(note)
    const next: InteractionState = {
      kind: 'resize',
      noteId: note.id,
      edge,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originLayout,
    }
    interactionRef.current = next
    setInteraction(next)
  }

  const handleKeyboardResize = (note: StickyNoteRecord, deltaW: number, deltaH: number) => {
    const origin = getOriginLayout(note)
    const next = isFreeform
      ? clampNoteLayout(
          {
            ...origin,
            width: origin.width + deltaW,
            height: origin.height + deltaH,
          },
          containerWidth,
        )
      : {
          ...origin,
          height: Math.max(MIN_NOTE_HEIGHT, Math.round(origin.height + deltaH)),
        }
    onCommitLayout(note.id, next)
  }

  const handleSafeEdit = (note: StickyNoteRecord) => {
    if (suppressClickNoteRef.current === note.id) return
    onEditNote(note)
  }

  return (
    <div
      ref={containerRef}
      data-note-canvas={isFreeform ? 'freeform' : 'stacked'}
      style={isFreeform && canvasHeight ? { height: `${canvasHeight}px` } : undefined}
      className={
        isFreeform
          ? 'relative w-full transition-[height] duration-150 ease-out motion-reduce:transition-none'
          : 'flex w-full flex-col gap-3'
      }
    >
      {orderedNotes.map((note) => {
        const isActive = interaction?.noteId === note.id
        const isDragging = Boolean(isActive && interaction?.kind === 'drag' && interaction.engaged)
        const isResizing = Boolean(isActive && interaction?.kind === 'resize')
        const layout = isFreeform ? activeLayouts[note.id] : undefined
        const activeGroupId = resolveNoteGroupId(note, validGroupIds)

        const zIndex = isDragging || isResizing ? 30 : note.pinned ? 10 : 1

        if (isFreeform && layout) {
          return (
            <div
              key={note.id}
              data-note-slot={note.id}
              style={{
                position: 'absolute',
                left: `${layout.x}px`,
                top: `${layout.y}px`,
                width: `${layout.width}px`,
                height: `${layout.height}px`,
                zIndex,
              }}
              className="will-change-[left,top,width,height]"
            >
              <NoteCard
                note={note}
                groups={groups}
                activeGroupId={activeGroupId}
                tabIndex={expanded ? 0 : -1}
                freeform={allowFreeformDrag}
                isDragging={isDragging}
                isResizing={isResizing}
                onEdit={handleSafeEdit}
                onDelete={onDeleteNote}
                onTogglePin={onTogglePin}
                onColorChange={onColorChange}
                onMoveToGroup={onMoveToGroup}
                onSetReminder={onSetReminder}
                onClearReminder={onClearReminder}
                nowMs={nowMs}
                onDragStart={handleDragStart}
                onResizeStart={handleResizeStart}
                onKeyboardResize={handleKeyboardResize}
              />
            </div>
          )
        }

        const mobileHeight = note.layout?.height
          ? Math.max(
              MIN_NOTE_HEIGHT,
              draftLayout?.noteId === note.id ? draftLayout.layout.height : note.layout.height,
            )
          : draftLayout?.noteId === note.id
            ? Math.max(MIN_NOTE_HEIGHT, draftLayout.layout.height)
            : undefined

        return (
          <div
            key={note.id}
            data-note-slot={note.id}
            style={mobileHeight ? { height: `${mobileHeight}px` } : undefined}
            className="w-full"
          >
            <NoteCard
              note={note}
              groups={groups}
              activeGroupId={activeGroupId}
              tabIndex={expanded ? 0 : -1}
              isResizing={isResizing}
              onEdit={handleSafeEdit}
              onDelete={onDeleteNote}
              onTogglePin={onTogglePin}
              onColorChange={onColorChange}
              onMoveToGroup={onMoveToGroup}
              onSetReminder={onSetReminder}
              onClearReminder={onClearReminder}
              nowMs={nowMs}
              onResizeStart={handleResizeStart}
              onKeyboardResize={handleKeyboardResize}
            />
          </div>
        )
      })}
    </div>
  )
}
