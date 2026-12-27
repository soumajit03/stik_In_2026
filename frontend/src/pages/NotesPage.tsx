import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DailyActiveTasksSection } from '@/features/notes/components/DailyActiveTasksSection'
import { DeleteNoteDialog } from '@/features/notes/components/DeleteNoteDialog'
import { MyNotesSection } from '@/features/notes/components/MyNotesSection'
import { NoteFormDialog } from '@/features/notes/components/NoteFormDialog'
import {
  DEFAULT_NOTE_GROUP_ID,
  type CreateNoteInput,
  type StickyNoteRecord,
  type UpdateNoteInput,
} from '@/features/notes/types/note'
import { useNoteGroups, useNotes } from '@/hooks/useNotes'
import { noteService } from '@/services/noteService'

export function NotesPage() {
  const notes = useNotes()
  const groups = useNoteGroups()

  const [myNotesExpanded, setMyNotesExpanded] = useState(false)
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [editingNote, setEditingNote] = useState<StickyNoteRecord | null>(null)
  const [deletingNote, setDeletingNote] = useState<StickyNoteRecord | null>(null)

  const createBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault()
    const target = lastTriggerRef.current
    if (target && target.isConnected) {
      target.focus()
    } else if (createBtnRef.current && createBtnRef.current.isConnected) {
      createBtnRef.current.focus()
    }
    lastTriggerRef.current = null
  }

  const openCreate = () => {
    lastTriggerRef.current = createBtnRef.current
    setFormMode('create')
    setEditingNote(null)
    setFormOpen(true)
  }

  const openEdit = (note: StickyNoteRecord) => {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body) {
      lastTriggerRef.current = active
    }
    setFormMode('edit')
    setEditingNote(note)
    setFormOpen(true)
  }

  const openDelete = (note: StickyNoteRecord) => {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body) {
      lastTriggerRef.current = active
    }
    setDeletingNote(note)
  }

  const handleFormSubmit = (data: CreateNoteInput | UpdateNoteInput) => {
    if (formMode === 'create') {
      const targetGroupId =
        selectedGroupId !== 'all' && groups.some((g) => g.id === selectedGroupId)
          ? selectedGroupId
          : DEFAULT_NOTE_GROUP_ID
      noteService.createNote({
        ...(data as CreateNoteInput),
        groupId: targetGroupId,
      })
      setMyNotesExpanded(true)
    } else if (editingNote) {
      noteService.updateNote(editingNote.id, data as UpdateNoteInput)
    }
    setFormOpen(false)
    setEditingNote(null)
  }

  const handleConfirmDelete = (note: StickyNoteRecord) => {
    noteService.deleteNote(note.id)
    setDeletingNote(null)
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] px-[var(--space-page-x)] py-[var(--space-page-y)] lg:px-6 lg:py-3.5">
      <div className="space-y-3.5 pb-2">
        {/* Page header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="type-page-title text-foreground">Sticky Notes</h2>
            <p className="type-secondary mt-1">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'} · today&apos;s active tasks and
              personal notes
            </p>
          </div>

          <Button
            ref={createBtnRef}
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto"
          >
            <Plus aria-hidden="true" />
            Create Note
          </Button>
        </div>

        {/* Section A: Daily Active Tasks (shared taskService source of truth) */}
        <DailyActiveTasksSection />

        {/* Section B: My Notes (collapsible accordion containing all sticky notes + quick pad) */}
        <MyNotesSection
          notes={notes}
          groups={groups}
          expanded={myNotesExpanded}
          onExpandedChange={setMyNotesExpanded}
          selectedGroupId={selectedGroupId}
          onSelectedGroupChange={setSelectedGroupId}
          onCreateNote={openCreate}
          onEditNote={openEdit}
          onDeleteNote={openDelete}
        />
      </div>

      <NoteFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialNote={editingNote}
        onSubmit={handleFormSubmit}
        onCloseAutoFocus={handleCloseAutoFocus}
      />

      <DeleteNoteDialog
        note={deletingNote}
        open={Boolean(deletingNote)}
        onOpenChange={(open) => {
          if (!open) setDeletingNote(null)
        }}
        onConfirm={handleConfirmDelete}
        onCloseAutoFocus={handleCloseAutoFocus}
      />
    </div>
  )
}
