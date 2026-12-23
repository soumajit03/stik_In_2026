import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Folder,
  Pencil,
  Repeat,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import type { TaskRecord, TaskStatus } from '@/features/dashboard/types/dashboard'
import { PRIORITY_BADGE_VARIANT, PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import {
  getRecurrenceLabel,
  isCarryForwardPriority,
  isRecurringTask,
} from '@/services/recurrenceEngine'
import { formatRelativeDueLabel, getOverdueDays, resolveTaskStatus } from '@/services/taskSelectors'

interface TaskDetailsDialogProps {
  task: TaskRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (task: TaskRecord) => void
  onDelete: (task: TaskRecord) => void
  onToggleComplete?: (task: TaskRecord) => void
  onCloseAutoFocus?: (event: Event) => void
}

const statusBadgeVariant: Record<TaskStatus, 'success' | 'outline' | 'destructive' | 'warning'> = {
  completed: 'success',
  pending: 'outline',
  overdue: 'destructive',
  missed: 'warning',
}

const statusLabel: Record<TaskStatus, string> = {
  completed: 'Completed',
  pending: 'Pending',
  overdue: 'Overdue',
  missed: 'Missed',
}

function formatDateTime(iso?: string): string {
  if (!iso) return 'Not recorded'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Not recorded'
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function TaskDetailsDialog({
  task,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onToggleComplete,
  onCloseAutoFocus,
}: TaskDetailsDialogProps) {
  if (!task) return null

  const status = resolveTaskStatus(task)
  const dueLabel = formatRelativeDueLabel(task.dueDate)
  const priorityText = PRIORITY_LABEL[task.priority]
  const recurring = isRecurringTask(task)
  const carryForward = recurring && isCarryForwardPriority(task.priority)
  const overdueDays = getOverdueDays(task)
  const showCarryForwardReminder = carryForward && status === 'overdue'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge variant={statusBadgeVariant[status]}>{statusLabel[status]}</Badge>
            <Badge variant={PRIORITY_BADGE_VARIANT[task.priority]}>{priorityText} Priority</Badge>
            {recurring && (
              <Badge variant="outline" className="gap-1">
                <Repeat className="size-3" aria-hidden="true" />
                {getRecurrenceLabel(task.recurrenceFrequency)}
                {task.recurrenceEnabled === false ? ' (Stopped)' : ''}
              </Badge>
            )}
            {task.isTodayFocus && (
              <Badge variant="brand" className="gap-1">
                <Sparkles className="size-3" aria-hidden="true" />
                Today&apos;s Focus
              </Badge>
            )}
          </div>
          <DialogTitle className="break-words text-lg leading-snug">{task.title}</DialogTitle>
          <DialogDescription>
            {task.description ? task.description : 'No description provided for this task.'}
          </DialogDescription>
        </DialogHeader>

        {showCarryForwardReminder && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Incomplete since <span className="font-semibold">{task.dueDate}</span> ({overdueDays}{' '}
              {overdueDays === 1 ? 'day' : 'days'} overdue). High/Critical recurring tasks stay
              pending until completed.
            </p>
          </div>
        )}

        <Separator />

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="type-meta inline-flex items-center gap-1.5">
              <Folder className="size-3.5" aria-hidden="true" />
              Category
            </dt>
            <dd className="mt-1 font-medium text-foreground">{task.category}</dd>
          </div>

          <div>
            <dt className="type-meta inline-flex items-center gap-1.5">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {recurring ? 'Scheduled Date' : 'Due Date'}
            </dt>
            <dd className="mt-1 font-medium text-foreground">
              {task.dueDate
                ? task.dueTime
                  ? `${dueLabel} (${task.dueDate}) · ${task.dueTime}`
                  : `${dueLabel} (${task.dueDate})`
                : task.dueTime
                  ? `No due date · ${task.dueTime}`
                  : 'No due date'}
            </dd>
          </div>

          <div>
            <dt className="type-meta inline-flex items-center gap-1.5">
              <Repeat className="size-3.5" aria-hidden="true" />
              Repeat
            </dt>
            <dd className="mt-1 font-medium text-foreground">
              {recurring
                ? `${getRecurrenceLabel(task.recurrenceFrequency)}${
                    task.recurrenceEnabled === false
                      ? ' (Stopped)'
                      : isCarryForwardPriority(task.priority)
                        ? ' · Carry forward'
                        : ' · Missed on expiry'
                  }`
                : 'Does not repeat'}
            </dd>
          </div>

          <div>
            <dt className="type-meta inline-flex items-center gap-1.5">
              <Tag className="size-3.5" aria-hidden="true" />
              Tags
            </dt>
            <dd className="mt-1">
              {task.tags && task.tags.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5" aria-label="Task tags">
                  {task.tags.map((tag) => (
                    <li key={tag}>
                      <Badge variant="secondary" className="gap-1 px-2 py-0.5 text-xs">
                        <Tag className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                        {tag}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted-foreground">No tags</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="type-meta">Created</dt>
            <dd className="mt-1 text-foreground">{formatDateTime(task.createdAt)}</dd>
          </div>

          <div>
            <dt className="type-meta">Last updated</dt>
            <dd className="mt-1 text-foreground">{formatDateTime(task.updatedAt)}</dd>
          </div>

          {task.isCompleted && task.completedAt && (
            <div>
              <dt className="type-meta">Completed</dt>
              <dd className="mt-1 text-foreground">{formatDateTime(task.completedAt)}</dd>
            </div>
          )}

          {task.isMissed && task.missedAt && (
            <div>
              <dt className="type-meta">Marked missed</dt>
              <dd className="mt-1 text-foreground">{formatDateTime(task.missedAt)}</dd>
            </div>
          )}
        </dl>

        <DialogFooter className="mt-2 flex-wrap">
          <Button
            type="button"
            variant="destructive"
            onClick={() => onDelete(task)}
            className="sm:mr-auto"
          >
            <Trash2 aria-hidden="true" />
            Delete
          </Button>
          {!task.isMissed && onToggleComplete && (
            <Button type="button" variant="outline" onClick={() => onToggleComplete(task)}>
              {task.isCompleted ? (
                <>
                  <RotateCcw aria-hidden="true" />
                  Mark Pending
                </>
              ) : (
                <>
                  <CheckCircle2 aria-hidden="true" />
                  Complete
                </>
              )}
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {!task.isMissed && (
            <Button type="button" onClick={() => onEdit(task)}>
              <Pencil aria-hidden="true" />
              Edit
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
