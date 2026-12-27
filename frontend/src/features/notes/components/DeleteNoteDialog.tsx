import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { StickyNoteRecord } from '@/features/notes/types/note'

interface DeleteNoteDialogProps {
  note: StickyNoteRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (note: StickyNoteRecord) => void
  onCloseAutoFocus?: (event: Event) => void
}

export function DeleteNoteDialog({
  note,
  open,
  onOpenChange,
  onConfirm,
  onCloseAutoFocus,
}: DeleteNoteDialogProps) {
  if (!note) return null
  const label = note.title || 'Untitled note'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Delete Note</DialogTitle>
          <DialogDescription>
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold text-foreground">&ldquo;{label}&rdquo;</span>? This
            action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={() => onConfirm(note)}>
            Delete Note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
