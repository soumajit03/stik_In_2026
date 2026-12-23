import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { TaskRecord } from '@/features/dashboard/types/dashboard'
import { isRecurringTask } from '@/services/recurrenceEngine'

interface DeleteTaskDialogProps {
  task: TaskRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (task: TaskRecord, mode: 'occurrence' | 'series') => void
  onCloseAutoFocus?: (event: Event) => void
}

export function DeleteTaskDialog({
  task,
  open,
  onOpenChange,
  onConfirm,
  onCloseAutoFocus,
}: DeleteTaskDialogProps) {
  if (!task) return null

  const activeRecurring =
    isRecurringTask(task) && task.recurrenceEnabled !== false && !task.isMissed

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{activeRecurring ? 'Delete Recurring Task' : 'Delete Task'}</DialogTitle>
          <DialogDescription>
            {activeRecurring ? (
              <>
                Choose how to handle{' '}
                <span className="font-semibold text-foreground">&ldquo;{task.title}&rdquo;</span>.
                Stopping the series prevents future occurrences while preserving completed and
                missed history.
              </>
            ) : (
              <>
                Are you sure you want to permanently delete{' '}
                <span className="font-semibold text-foreground">&ldquo;{task.title}&rdquo;</span>?
                This action cannot be undone.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {activeRecurring ? (
            <>
              <Button type="button" variant="outline" onClick={() => onConfirm(task, 'series')}>
                Stop Series
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => onConfirm(task, 'occurrence')}
              >
                Delete Occurrence
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={() => onConfirm(task, 'occurrence')}
            >
              Delete Task
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
