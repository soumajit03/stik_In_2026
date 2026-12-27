import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react'
import {
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  ListOrdered,
  NotebookPen,
  Plus,
  SearchX,
  StickyNote,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NoteCanvas } from '@/features/notes/components/NoteCanvas'
import { NoteGroupBar } from '@/features/notes/components/NoteGroupBar'
import {
  NoteGroupDialog,
  type NoteGroupDialogMode,
} from '@/features/notes/components/NoteGroupDialog'
import { NoteToolbar } from '@/features/notes/components/NoteToolbar'
import {
  DEFAULT_NOTE_GROUP_ID,
  type NoteColorId,
  type NoteGroup,
  type NoteReminder,
  type StickyNoteLayout,
  type StickyNoteRecord,
} from '@/features/notes/types/note'
import {
  getBlocksSummary,
  getNumberedOrdinal,
  handleBackspaceOnBlock,
  handleEnterOnBlock,
  toggleBlockNumbered,
  type NoteEditorBlock,
} from '@/features/notes/utils/noteBlocks'
import { countNotesByGroup } from '@/features/notes/utils/noteGroups'
import { countAttentionReminders } from '@/features/notes/utils/noteReminders'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { myNotesService } from '@/services/myNotesService'
import {
  DEFAULT_NOTE_SEARCH_QUERY,
  noteSearchService,
  type NoteSearchQuery,
} from '@/services/noteSearchService'
import { noteService } from '@/services/noteService'
import { cn } from '@/utils/cn'

const PANEL_ID = 'my-notes-editor-panel'

interface MyNotesSectionProps {
  notes: readonly StickyNoteRecord[]
  groups: readonly NoteGroup[]
  expanded: boolean
  onExpandedChange: (next: boolean) => void
  selectedGroupId: string
  onSelectedGroupChange: (groupId: string) => void
  onCreateNote: () => void
  onEditNote: (note: StickyNoteRecord) => void
  onDeleteNote: (note: StickyNoteRecord) => void
}

function autoResizeTextarea(el: HTMLTextAreaElement | null) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function formatSavedTime(iso: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function MyNotesSection({
  notes,
  groups,
  expanded,
  onExpandedChange,
  selectedGroupId,
  onSelectedGroupChange,
  onCreateNote,
  onEditNote,
  onDeleteNote,
}: MyNotesSectionProps) {
  const revision = useSyncExternalStore(
    myNotesService.subscribe,
    myNotesService.getRevision,
    myNotesService.getRevision,
  )
  const doc = useMemo(() => {
    void revision
    return myNotesService.loadMyNotes()
  }, [revision])

  const [searchQuery, setSearchQuery] = useState<NoteSearchQuery>(DEFAULT_NOTE_SEARCH_QUERY)
  const [groupDialog, setGroupDialog] = useState<NoteGroupDialogMode | null>(null)
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const pendingFocusRef = useRef<{ blockId: string; caretOffset: number } | null>(null)
  const blockRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map())

  const hasActiveReminders = useMemo(
    () => notes.some((n) => Boolean(n.reminder && !n.reminder.dismissedAt)),
    [notes],
  )

  useEffect(() => {
    if (!hasActiveReminders) return
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000)
    return () => window.clearInterval(id)
  }, [hasActiveReminders])

  const debouncedText = useDebouncedValue(searchQuery.text, 180)

  const effectiveQuery: NoteSearchQuery = useMemo(
    () => ({
      ...searchQuery,
      text: debouncedText,
      groupId: selectedGroupId,
    }),
    [searchQuery, debouncedText, selectedGroupId],
  )

  const searchResult = useMemo(
    () => noteSearchService.executeQuery(notes, groups, doc.blocks, effectiveQuery),
    [notes, groups, doc.blocks, effectiveQuery],
  )

  const groupCounts = useMemo(() => countNotesByGroup(notes, groups), [notes, groups])
  const matchedBlockIdSet = useMemo(
    () => new Set(searchResult.matchedBlockIds),
    [searchResult.matchedBlockIds],
  )

  const summary = useMemo(() => getBlocksSummary(doc.blocks), [doc.blocks])
  const activeBlock =
    doc.blocks.find((b) => b.id === activeBlockId) ?? doc.blocks[doc.blocks.length - 1]
  const isNumberedActive = activeBlock?.type === 'numbered'

  useEffect(() => {
    if (!expanded) return
    for (const el of blockRefs.current.values()) {
      autoResizeTextarea(el)
    }
  }, [expanded, doc.blocks])

  useEffect(() => {
    const pending = pendingFocusRef.current
    if (!pending) return
    const target = blockRefs.current.get(pending.blockId)
    if (!target) return
    pendingFocusRef.current = null
    target.focus()
    target.setSelectionRange(pending.caretOffset, pending.caretOffset)
  }, [doc.blocks])

  const commitBlocks = (
    nextBlocks: readonly NoteEditorBlock[],
    focus?: { blockId: string; caretOffset: number },
  ) => {
    if (focus) {
      pendingFocusRef.current = focus
      setActiveBlockId(focus.blockId)
    }
    myNotesService.saveMyNotesBlocks(nextBlocks)
  }

  const handleToggleNumbered = () => {
    const targetId = activeBlock?.id ?? doc.blocks[0]?.id
    if (!targetId) return
    const next = toggleBlockNumbered(doc.blocks, targetId)
    const targetEl = blockRefs.current.get(targetId)
    const caret = targetEl?.selectionStart ?? 0
    commitBlocks(next, { blockId: targetId, caretOffset: caret })
  }

  const handleTextChange = (index: number, value: string) => {
    const next = doc.blocks.map((block, i) => (i === index ? { ...block, text: value } : block))
    commitBlocks(next)
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = event.currentTarget

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      const result = handleEnterOnBlock(
        doc.blocks,
        index,
        el.selectionStart ?? 0,
        el.selectionEnd ?? 0,
      )
      commitBlocks(result.blocks, {
        blockId: result.focusBlockId,
        caretOffset: result.caretOffset,
      })
      return
    }

    if (event.key === 'Backspace') {
      const result = handleBackspaceOnBlock(
        doc.blocks,
        index,
        el.selectionStart ?? 0,
        el.selectionEnd ?? 0,
      )
      if (result) {
        event.preventDefault()
        commitBlocks(result.blocks, {
          blockId: result.focusBlockId,
          caretOffset: result.caretOffset,
        })
      }
      return
    }

    if (event.key === 'ArrowUp' && index > 0 && el.selectionStart === 0) {
      const prev = doc.blocks[index - 1]
      const prevEl = blockRefs.current.get(prev.id)
      if (prevEl) {
        event.preventDefault()
        prevEl.focus()
        prevEl.setSelectionRange(prev.text.length, prev.text.length)
      }
      return
    }

    if (
      event.key === 'ArrowDown' &&
      index < doc.blocks.length - 1 &&
      el.selectionEnd === el.value.length
    ) {
      const nextBlock = doc.blocks[index + 1]
      const nextEl = blockRefs.current.get(nextBlock.id)
      if (nextEl) {
        event.preventDefault()
        nextEl.focus()
        nextEl.setSelectionRange(0, 0)
      }
    }
  }

  const savedTimeLabel = formatSavedTime(doc.updatedAt)
  const noteCountLabel = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`
  const hasCustomLayout = notes.some((note) => Boolean(note.layout))
  const pinnedCount = notes.filter((note) => Boolean(note.pinned)).length
  const reminderCounts = useMemo(() => countAttentionReminders(notes, nowMs), [notes, nowMs])
  const attentionReminderCount = reminderCounts.due + reminderCounts.overdue

  const handleTogglePin = (note: StickyNoteRecord) => {
    noteService.togglePinNote(note.id)
  }

  const handleColorChange = (note: StickyNoteRecord, color: NoteColorId) => {
    noteService.setNoteColor(note.id, color)
  }

  const handleMoveToGroup = (note: StickyNoteRecord, groupId: string) => {
    noteService.moveNoteToGroup(note.id, groupId)
  }

  const handleSetReminder = (note: StickyNoteRecord, reminder: NoteReminder) => {
    noteService.setNoteReminder(note.id, reminder)
    setNowMs(Date.now())
  }

  const handleClearReminder = (note: StickyNoteRecord) => {
    noteService.clearNoteReminder(note.id)
  }

  const handleCommitLayout = (noteId: string, layout: StickyNoteLayout) => {
    noteService.updateNoteLayout(noteId, layout)
  }

  const handleArrangeNotes = () => {
    noteService.resetAllLayouts()
  }

  const handleQueryChange = (patch: Partial<NoteSearchQuery>) => {
    setSearchQuery((prev) => ({ ...prev, ...patch }))
  }

  const handleClearAllFilters = () => {
    setSearchQuery(DEFAULT_NOTE_SEARCH_QUERY)
    onSelectedGroupChange('all')
  }

  const handleCreateGroup = (name: string) => {
    const created = noteService.createGroup(name)
    onSelectedGroupChange(created.id)
  }

  const handleRenameGroup = (id: string, name: string) => {
    noteService.renameGroup(id, name)
  }

  const handleDeleteGroup = (id: string) => {
    noteService.deleteGroup(id)
    if (selectedGroupId === id) {
      onSelectedGroupChange(DEFAULT_NOTE_GROUP_ID)
    }
  }

  const visibleNotes = searchResult.notes
  const isFiltered = searchResult.hasActiveQuery
  const liveHasAnyQuery =
    searchQuery.text.trim().length > 0 ||
    searchQuery.color !== 'all' ||
    searchQuery.pinned !== 'all' ||
    selectedGroupId !== 'all'

  return (
    <section aria-labelledby="my-notes-heading">
      <Card className="overflow-hidden">
        <button
          type="button"
          onClick={() => onExpandedChange(!expanded)}
          aria-expanded={expanded}
          aria-controls={PANEL_ID}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors outline-none hover:bg-surface-secondary/45 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-success dark:text-primary">
              <NotebookPen className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3
                id="my-notes-heading"
                className="type-section-title whitespace-nowrap text-foreground"
              >
                My Notes
              </h3>
              <p className="type-meta truncate">
                {noteCountLabel}
                {pinnedCount > 0 ? ` · ${pinnedCount} pinned` : ''}
                {summary.hasContent
                  ? ` · ${summary.preview}`
                  : ' · Expand to view notes and writing pad'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {attentionReminderCount > 0 && (
              <span
                data-notes-reminder-badge={attentionReminderCount}
                aria-label={
                  reminderCounts.overdue > 0
                    ? `${reminderCounts.overdue} overdue ${reminderCounts.overdue === 1 ? 'reminder' : 'reminders'}`
                    : `${reminderCounts.due} due ${reminderCounts.due === 1 ? 'reminder' : 'reminders'}`
                }
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none',
                  reminderCounts.overdue > 0
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-primary-subtle text-success dark:text-primary',
                )}
              >
                <BellRing className="size-3 shrink-0" aria-hidden="true" />
                <span className="hidden min-[420px]:inline">
                  {reminderCounts.overdue > 0
                    ? `${reminderCounts.overdue} overdue`
                    : `${reminderCounts.due} due`}
                </span>
                <span className="min-[420px]:hidden">
                  {reminderCounts.overdue > 0 ? reminderCounts.overdue : reminderCounts.due}
                </span>
              </span>
            )}
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-secondary px-1.5 text-[11px] font-semibold leading-none text-muted-foreground">
              {notes.length}
            </span>
            {summary.hasContent && savedTimeLabel && (
              <span className="hidden items-center gap-1 rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-success sm:inline-flex dark:text-primary">
                <Check className="size-3" aria-hidden="true" />
                Saved {savedTimeLabel}
              </span>
            )}
            {expanded ? (
              <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
        </button>

        <div
          id={PANEL_ID}
          aria-hidden={!expanded}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
            expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className={cn('overflow-hidden', !expanded && 'invisible')}>
            {/* Sticky Note Organization, Search, Filters & Canvas */}
            <div className="space-y-2.5 border-t border-border px-4 py-3 sm:px-5 sm:py-3.5">
              <NoteToolbar
                query={{ ...searchQuery, groupId: selectedGroupId }}
                hasAnyQuery={liveHasAnyQuery}
                activeFilterCount={searchResult.activeFilterCount}
                hasCustomLayout={hasCustomLayout}
                showArrange={!isFiltered}
                tabIndex={expanded ? 0 : -1}
                onQueryChange={handleQueryChange}
                onClearAll={handleClearAllFilters}
                onArrange={handleArrangeNotes}
                onCreateNote={onCreateNote}
              />

              <NoteGroupBar
                groups={groups}
                counts={groupCounts}
                totalCount={notes.length}
                selectedGroupId={selectedGroupId}
                tabIndex={expanded ? 0 : -1}
                onSelectGroup={onSelectedGroupChange}
                onRequestCreate={() => setGroupDialog({ kind: 'create' })}
                onRequestRename={(group) => setGroupDialog({ kind: 'rename', group })}
                onRequestDelete={(group, noteCount) =>
                  setGroupDialog({ kind: 'delete', group, noteCount })
                }
              />

              {notes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-secondary/20 px-5 py-9 text-center">
                  <div className="mb-2.5 flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-success dark:text-primary">
                    <StickyNote className="size-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No sticky notes yet</p>
                  <p className="type-meta mt-1 max-w-xs">
                    Capture ideas, meeting notes, and quick reminders inside My Notes.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    tabIndex={expanded ? 0 : -1}
                    onClick={onCreateNote}
                    className="mt-3.5"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Create Note
                  </Button>
                </div>
              ) : visibleNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-secondary/20 px-5 py-7 text-center">
                  <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-surface-secondary text-muted-foreground">
                    <SearchX className="size-4" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-foreground">No matching notes</p>
                  <p className="type-meta mt-1 max-w-xs">
                    {searchResult.matchedBlockIds.length > 0
                      ? `Found ${searchResult.matchedBlockIds.length} matching ${searchResult.matchedBlockIds.length === 1 ? 'item' : 'items'} in Quick pad below.`
                      : 'Try adjusting your search query, group, color, or pin filters.'}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    tabIndex={expanded ? 0 : -1}
                    onClick={handleClearAllFilters}
                    className="mt-3 h-8 text-xs"
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <NoteCanvas
                  notes={visibleNotes}
                  groups={groups}
                  expanded={expanded}
                  isFiltered={isFiltered}
                  onEditNote={onEditNote}
                  onDeleteNote={onDeleteNote}
                  onTogglePin={handleTogglePin}
                  onColorChange={handleColorChange}
                  onMoveToGroup={handleMoveToGroup}
                  onSetReminder={handleSetReminder}
                  onClearReminder={handleClearReminder}
                  nowMs={nowMs}
                  onCommitLayout={handleCommitLayout}
                />
              )}
            </div>

            {/* Structured Writing Pad (paragraphs & numbered lists, auto-saved) */}
            <div className="border-t border-border">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-secondary/35 px-4 py-1.5 sm:px-5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Quick pad
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    tabIndex={expanded ? 0 : -1}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleToggleNumbered}
                    aria-pressed={Boolean(isNumberedActive)}
                    aria-label="Toggle numbered list"
                    className={cn(
                      'h-8 gap-1.5 px-2.5 text-xs',
                      isNumberedActive &&
                        'border-primary/50 bg-primary-subtle text-success dark:text-primary',
                    )}
                  >
                    <ListOrdered className="size-3.5" aria-hidden="true" />
                    Numbered list
                  </Button>
                  {searchResult.matchedBlockIds.length > 0 && (
                    <span
                      data-quickpad-match-count={searchResult.matchedBlockIds.length}
                      className="inline-flex items-center rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-success dark:text-primary"
                    >
                      {searchResult.matchedBlockIds.length}{' '}
                      {searchResult.matchedBlockIds.length === 1 ? 'match' : 'matches'}
                    </span>
                  )}
                </div>

                <span className="type-meta inline-flex items-center gap-1">
                  {savedTimeLabel ? (
                    <>
                      <Check className="size-3 text-success dark:text-primary" aria-hidden="true" />
                      Auto-saved at {savedTimeLabel}
                    </>
                  ) : (
                    'Changes save automatically'
                  )}
                </span>
              </div>

              <div
                role="group"
                aria-label="My Notes editor"
                className="space-y-1 px-4 py-2 sm:px-5"
              >
                {doc.blocks.map((block, index) => {
                  const ordinal = getNumberedOrdinal(doc.blocks, index)
                  const isNumbered = ordinal !== null
                  const isMatch = matchedBlockIdSet.has(block.id)

                  return (
                    <div
                      key={block.id}
                      data-block-match={isMatch ? 'true' : undefined}
                      className={cn(
                        'flex items-start gap-2 rounded-md transition-colors',
                        isMatch && 'bg-primary-subtle/60 ring-1 ring-primary/40',
                      )}
                    >
                      {isNumbered && (
                        <span
                          aria-hidden="true"
                          className="w-6 shrink-0 select-none pt-1 text-right text-sm font-semibold tabular-nums text-success dark:text-primary"
                        >
                          {ordinal}.
                        </span>
                      )}
                      <textarea
                        ref={(el) => {
                          if (el) blockRefs.current.set(block.id, el)
                          else blockRefs.current.delete(block.id)
                        }}
                        rows={1}
                        tabIndex={expanded ? 0 : -1}
                        data-block-type={block.type}
                        data-block-ordinal={ordinal ?? undefined}
                        aria-label={isNumbered ? `List item ${ordinal}` : `Paragraph ${index + 1}`}
                        value={block.text}
                        onFocus={() => setActiveBlockId(block.id)}
                        onChange={(e) => {
                          handleTextChange(index, e.target.value)
                          autoResizeTextarea(e.currentTarget)
                        }}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        placeholder={
                          isNumbered
                            ? 'List item...'
                            : index === 0
                              ? 'Write a paragraph or click Numbered list...'
                              : 'Continue writing...'
                        }
                        className="min-h-[28px] w-full flex-1 resize-none scroll-mt-20 scroll-mb-24 overflow-hidden rounded-md bg-transparent px-1.5 py-1 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:bg-surface-secondary/35 focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  )
                })}
              </div>

              <div className="border-t border-border/60 bg-surface-secondary/20 px-4 py-1.5 text-[11px] text-muted-foreground sm:px-5">
                Tip: Press <kbd className="rounded border border-border px-1">Enter</kbd> for the
                next numbered item, press it twice or{' '}
                <kbd className="rounded border border-border px-1">Backspace</kbd> on an empty item
                to exit list mode.
              </div>
            </div>
          </div>
        </div>
      </Card>

      <NoteGroupDialog
        state={groupDialog}
        onClose={() => setGroupDialog(null)}
        onCreate={handleCreateGroup}
        onRename={handleRenameGroup}
        onDelete={handleDeleteGroup}
      />
    </section>
  )
}
