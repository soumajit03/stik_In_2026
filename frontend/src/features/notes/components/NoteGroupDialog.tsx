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
import type { NoteGroup } from '@/features/notes/types/note'

export type NoteGroupDialogMode =
  | { kind: 'create' }
  | { kind: 'rename'; group: NoteGroup }
  | { kind: 'delete'; group: NoteGroup; noteCount: number }

interface NoteGroupDialogProps {
  state: NoteGroupDialogMode | null
  onClose: () => void
  onCreate: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}

export function NoteGroupDialog({
  state,
  onClose,
  onCreate,
  onRename,
  onDelete,
}: NoteGroupDialogProps) {
  const open = Boolean(state)
  const key =
    state?.kind === 'rename'
      ? `rename-${state.group.id}`
      : state?.kind === 'delete'
        ? `delete-${state.group.id}`
        : 'create'

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        className="sm:max-w-sm"
        {...(state?.kind === 'create' ? { 'aria-describedby': undefined } : {})}
      >
        {state?.kind === 'delete' ? (
          <>
            <DialogHeader>
              <DialogTitle>Delete Group</DialogTitle>
              <DialogDescription>
                Delete{' '}
                <span className="font-semibold text-foreground">
                  &ldquo;{state.group.name}&rdquo;
                </span>
                ?{' '}
                {state.noteCount === 0
                  ? 'This group has no notes.'
                  : `${state.noteCount} ${state.noteCount === 1 ? 'note' : 'notes'} will be moved safely to General. No notes will be deleted.`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  onDelete(state.group.id)
                  onClose()
                }}
              >
                Delete Group
              </Button>
            </DialogFooter>
          </>
        ) : state ? (
          <>
            <DialogHeader>
              <DialogTitle>{state.kind === 'create' ? 'Create Group' : 'Rename Group'}</DialogTitle>
              {state.kind === 'rename' && (
                <DialogDescription>
                  Update the name for{' '}
                  <span className="font-semibold text-foreground">
                    &ldquo;{state.group.name}&rdquo;
                  </span>
                  .
                </DialogDescription>
              )}
            </DialogHeader>
            <GroupNameForm
              key={key}
              initialName={state.kind === 'rename' ? state.group.name : ''}
              submitLabel={state.kind === 'create' ? 'Create Group' : 'Save Name'}
              onCancel={onClose}
              onSubmit={(name) => {
                if (state.kind === 'create') onCreate(name)
                else onRename(state.group.id, name)
                onClose()
              }}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

interface GroupNameFormProps {
  initialName: string
  submitLabel: string
  onCancel: () => void
  onSubmit: (name: string) => void
}

function GroupNameForm({ initialName, submitLabel, onCancel, onSubmit }: GroupNameFormProps) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const submittingRef = useRef(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    const trimmed = name.trim()
    if (!trimmed) {
      setError('Please enter a group name.')
      return
    }

    submittingRef.current = true
    try {
      setError(null)
      onSubmit(trimmed)
    } catch (err) {
      submittingRef.current = false
      setError(err instanceof Error ? err.message : 'Unable to save group.')
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-3">
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {error}
        </p>
      )}
      <div className="grid gap-1.5">
        <label htmlFor="note-group-name" className="text-sm font-medium text-foreground">
          Group name
        </label>
        <Input
          id="note-group-name"
          value={name}
          maxLength={40}
          autoFocus
          onChange={(e) => {
            setName(e.target.value)
            if (error) setError(null)
          }}
          placeholder="e.g. Work, Ideas, Study..."
        />
      </div>
      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </DialogFooter>
    </form>
  )
}
