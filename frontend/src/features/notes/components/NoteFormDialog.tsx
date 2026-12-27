import { useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type {
  CreateNoteInput,
  StickyNoteRecord,
  UpdateNoteInput,
} from '@/features/notes/types/note'

interface NoteFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  initialNote?: StickyNoteRecord | null
  onSubmit: (data: CreateNoteInput | UpdateNoteInput) => void
  onCloseAutoFocus?: (event: Event) => void
}

export function NoteFormDialog({
  open,
  onOpenChange,
  mode,
  initialNote,
  onSubmit,
  onCloseAutoFocus,
}: NoteFormDialogProps) {
  const formKey = `${mode}-${initialNote?.id ?? 'new'}-${open ? 'open' : 'closed'}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        {...(mode === 'create' ? { 'aria-describedby': undefined } : {})}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create Note' : 'Edit Note'}</DialogTitle>
          {mode === 'edit' && (
            <DialogDescription>
              Update the note title or content below. Changes save automatically on submit.
            </DialogDescription>
          )}
        </DialogHeader>

        {open && (
          <NoteFormBody
            key={formKey}
            mode={mode}
            initialNote={initialNote}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface NoteFormBodyProps {
  mode: 'create' | 'edit'
  initialNote?: StickyNoteRecord | null
  onCancel: () => void
  onSubmit: (data: CreateNoteInput | UpdateNoteInput) => void
}

function NoteFormBody({ mode, initialNote, onCancel, onSubmit }: NoteFormBodyProps) {
  const [title, setTitle] = useState(() =>
    mode === 'edit' && initialNote ? initialNote.title : '',
  )
  const [content, setContent] = useState(() =>
    mode === 'edit' && initialNote ? initialNote.content : '',
  )
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    const trimmedTitle = title.trim()
    const trimmedContent = content.trim()
    if (!trimmedTitle && !trimmedContent) {
      setError('Please enter a note title or content.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      setError(null)
      onSubmit({ title: trimmedTitle, content: trimmedContent })
    } catch (err) {
      submittingRef.current = false
      setSubmitting(false)
      setError(err instanceof Error ? err.message : 'Unable to save note. Please try again.')
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="grid gap-1.5">
        <label htmlFor="note-title" className="text-sm font-medium text-foreground">
          Title
        </label>
        <Input
          id="note-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            if (error) setError(null)
          }}
          placeholder="Note title..."
          autoFocus
        />
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="note-content" className="text-sm font-medium text-foreground">
          Content
        </label>
        <textarea
          id="note-content"
          rows={7}
          value={content}
          onChange={(e) => {
            setContent(e.target.value)
            if (error) setError(null)
          }}
          placeholder="Write your note..."
          className="flex min-h-[150px] w-full resize-y rounded-lg border border-input bg-surface px-3 py-2.5 text-sm leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        />
      </div>

      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {mode === 'create' ? 'Create Note' : 'Save Changes'}
        </Button>
      </DialogFooter>
    </form>
  )
}
