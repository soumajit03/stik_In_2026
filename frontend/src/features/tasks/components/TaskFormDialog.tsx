import { useRef, useState, type FormEvent } from 'react'
import { ChevronUp, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CustomSelect, type CustomSelectOption } from '@/components/ui/custom-select'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { TimePicker } from '@/components/ui/time-picker'
import {
  DEFAULT_TASK_CATEGORY,
  PRIORITY_OPTIONS,
  RECURRENCE_OPTIONS,
  TASK_CATEGORIES,
  type CreateTaskInput,
  type EditScope,
  type RecurrenceFrequency,
  type TaskPriority,
  type TaskRecord,
  type UpdateTaskInput,
} from '@/features/dashboard/types/dashboard'
import { PRIORITY_DOT_CLASS } from '@/features/tasks/data/taskMetadata'
import { isCarryForwardPriority, isRecurringTask } from '@/services/recurrenceEngine'
import { isValidIsoDate, toLocalIsoDate, toLocalTime24 } from '@/services/taskSelectors'
import { normalizeTimeInput } from '@/services/taskService'
import { cn } from '@/utils/cn'

interface TaskFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  initialTask?: TaskRecord | null
  /** Optional local ISO date (YYYY-MM-DD) prefilled when creating from the Calendar. */
  defaultDueDate?: string
  onSubmit: (data: CreateTaskInput | UpdateTaskInput, scope?: EditScope) => void
  onCloseAutoFocus?: (event: Event) => void
}

interface FormState {
  title: string
  description: string
  category: string
  priority: TaskPriority
  dueDate: string
  dueTime: string
  isTodayFocus: boolean
  recurrenceFrequency: RecurrenceFrequency
  editScope: EditScope
}

interface FormErrors {
  title?: string
  category?: string
  dueDate?: string
  form?: string
}

function getInitialState(
  mode: 'create' | 'edit',
  task?: TaskRecord | null,
  defaultDueDate?: string,
): FormState {
  if (mode === 'edit' && task) {
    return {
      title: task.title,
      description: task.description ?? '',
      category: task.category,
      priority: task.priority,
      dueDate: task.dueDate ?? '',
      dueTime: normalizeTimeInput(task.dueTime),
      isTodayFocus: Boolean(task.isTodayFocus),
      recurrenceFrequency:
        task.recurrenceEnabled === false ? 'none' : (task.recurrenceFrequency ?? 'none'),
      editScope: 'occurrence',
    }
  }

  const now = new Date()
  return {
    title: '',
    description: '',
    category: DEFAULT_TASK_CATEGORY,
    priority: 'medium',
    dueDate:
      defaultDueDate && isValidIsoDate(defaultDueDate) ? defaultDueDate : toLocalIsoDate(now),
    dueTime: toLocalTime24(now),
    isTodayFocus: false,
    recurrenceFrequency: 'none',
    editScope: 'occurrence',
  }
}

export function TaskFormDialog({
  open,
  onOpenChange,
  mode,
  initialTask,
  defaultDueDate,
  onSubmit,
  onCloseAutoFocus,
}: TaskFormDialogProps) {
  const formKey = `${mode}-${initialTask?.id ?? 'new'}-${defaultDueDate ?? ''}-${open ? 'open' : 'closed'}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        {...(mode === 'create' ? { 'aria-describedby': undefined } : {})}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create Task' : 'Edit Task'}</DialogTitle>
          {mode === 'edit' && (
            <DialogDescription>
              Update the task details below. Unchanged fields and completion status are preserved.
            </DialogDescription>
          )}
        </DialogHeader>

        {open && (
          <TaskFormBody
            key={formKey}
            mode={mode}
            initialTask={initialTask}
            defaultDueDate={defaultDueDate}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface TaskFormBodyProps {
  mode: 'create' | 'edit'
  initialTask?: TaskRecord | null
  defaultDueDate?: string
  onCancel: () => void
  onSubmit: (data: CreateTaskInput | UpdateTaskInput, scope?: EditScope) => void
}

function TaskFormBody({
  mode,
  initialTask,
  defaultDueDate,
  onCancel,
  onSubmit,
}: TaskFormBodyProps) {
  const [form, setForm] = useState<FormState>(() =>
    getInitialState(mode, initialTask, defaultDueDate),
  )
  const [descriptionOpen, setDescriptionOpen] = useState(() =>
    Boolean(mode === 'edit' && initialTask?.description?.trim()),
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const isLegacyCategory =
    Boolean(form.category) &&
    !TASK_CATEGORIES.includes(form.category as (typeof TASK_CATEGORIES)[number])

  const categoryOptions: CustomSelectOption[] = [
    ...(isLegacyCategory ? [{ value: form.category, label: `${form.category} (legacy)` }] : []),
    ...TASK_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
  ]

  const priorityOptions: CustomSelectOption<TaskPriority>[] = (
    form.priority === 'easy'
      ? [{ value: 'easy' as const, label: 'Easy (legacy)' }, ...PRIORITY_OPTIONS]
      : [...PRIORITY_OPTIONS]
  ).map((opt) => ({
    value: opt.value,
    label: opt.label,
    dotClassName: PRIORITY_DOT_CLASS[opt.value],
  }))

  const repeatOptions: CustomSelectOption<RecurrenceFrequency>[] = RECURRENCE_OPTIONS.map(
    (opt) => ({
      value: opt.value,
      label: opt.label,
    }),
  )

  const editingRecurring = mode === 'edit' && Boolean(initialTask && isRecurringTask(initialTask))
  const showRecurrenceHint = form.recurrenceFrequency !== 'none'
  const carryForward = isCarryForwardPriority(form.priority)
  const hasDescriptionText = form.description.trim().length > 0

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submittingRef.current) return

    const nextErrors: FormErrors = {}
    const trimmedTitle = form.title.trim()
    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required and cannot be blank.'
    }

    if (!form.category.trim()) {
      nextErrors.category = 'Please choose a category.'
    }

    if (form.dueDate && !isValidIsoDate(form.dueDate)) {
      nextErrors.dueDate = 'Please enter a valid due date.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      setErrors({})
      const now = new Date()
      // Only new tasks auto-default missing dueDate/dueTime to current local values;
      // editing preserves existing missing values untouched.
      const resolvedDueDate =
        mode === 'create' ? form.dueDate || toLocalIsoDate(now) : form.dueDate || undefined
      const resolvedDueTime =
        mode === 'create' ? form.dueTime || toLocalTime24(now) : form.dueTime || undefined

      // Intentionally omit `tags` so existing task tags are preserved untouched on edit
      // and new tasks never persist an unintended empty tags array.
      onSubmit(
        {
          title: trimmedTitle,
          description: form.description.trim() || undefined,
          category: form.category.trim(),
          priority: form.priority,
          dueDate: resolvedDueDate,
          dueTime: resolvedDueTime,
          isTodayFocus: form.isTodayFocus,
          recurrenceFrequency: form.recurrenceFrequency,
        },
        editingRecurring ? form.editScope : 'occurrence',
      )
    } catch (error) {
      submittingRef.current = false
      setSubmitting(false)
      setErrors({
        form: error instanceof Error ? error.message : 'Unable to save task. Please try again.',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {errors.form && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errors.form}
        </p>
      )}

      {/* 1. Title */}
      <div className="grid gap-1.5">
        <label htmlFor="task-title" className="text-sm font-medium text-foreground">
          Title <span className="text-destructive">*</span>
        </label>
        <Input
          id="task-title"
          value={form.title}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, title: e.target.value }))
            if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }))
          }}
          placeholder="e.g., Go running or complete assignment"
          aria-required="true"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
          autoFocus
        />
        {errors.title && (
          <p id="task-title-error" role="alert" className="text-xs text-destructive">
            {errors.title}
          </p>
        )}
      </div>

      {/* 2. Category (default: Personal) & Priority */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor="task-category" className="text-sm font-medium text-foreground">
            Category
          </label>
          <CustomSelect
            id="task-category"
            value={form.category}
            onValueChange={(next) => {
              setForm((prev) => ({ ...prev, category: next }))
              if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }))
            }}
            options={categoryOptions}
            placeholder="Select category"
            aria-invalid={Boolean(errors.category)}
          />
          {errors.category && (
            <p role="alert" className="text-xs text-destructive">
              {errors.category}
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="task-priority" className="text-sm font-medium text-foreground">
            Priority
          </label>
          <CustomSelect
            id="task-priority"
            value={form.priority}
            onValueChange={(next) => setForm((prev) => ({ ...prev, priority: next }))}
            options={priorityOptions}
            placeholder="Select priority"
          />
        </div>
      </div>

      {/* 3. Repeat */}
      <div className="grid gap-1.5">
        <label htmlFor="task-repeat" className="text-sm font-medium text-foreground">
          Repeat
        </label>
        <CustomSelect
          id="task-repeat"
          value={form.recurrenceFrequency}
          onValueChange={(next) => setForm((prev) => ({ ...prev, recurrenceFrequency: next }))}
          options={repeatOptions}
          placeholder="Select repeat schedule"
        />
        {showRecurrenceHint && (
          <p className="type-meta rounded-lg border border-border bg-surface-secondary/50 px-3 py-2 leading-relaxed">
            {carryForward
              ? 'High/Critical repeat: stays pending and reminds you until completed (no duplicate tasks created). Next occurrence schedules after completion.'
              : 'Low/Medium repeat: expired uncompleted occurrences move to Missed history, and the next scheduled occurrence appears automatically.'}
            {mode === 'edit' && !form.dueDate
              ? ' If no due date is set, today will be used as the start date.'
              : ''}
          </p>
        )}
      </div>

      {/* 4. Due date & Due time */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor="task-due-date" className="text-sm font-medium text-foreground">
            Due date{' '}
            {mode === 'edit' && (
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            )}
          </label>
          <DatePicker
            id="task-due-date"
            value={form.dueDate}
            onChange={(next) => {
              setForm((prev) => ({ ...prev, dueDate: next }))
              if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }))
            }}
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? 'task-due-date-error' : undefined}
          />
          {errors.dueDate && (
            <p id="task-due-date-error" role="alert" className="text-xs text-destructive">
              {errors.dueDate}
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="task-due-time" className="text-sm font-medium text-foreground">
            Due time{' '}
            {mode === 'edit' && (
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            )}
          </label>
          <TimePicker
            id="task-due-time"
            value={form.dueTime}
            onChange={(next) => setForm((prev) => ({ ...prev, dueTime: next }))}
          />
        </div>
      </div>

      {/* 5. Today's Focus */}
      <label
        htmlFor="task-today-focus"
        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-secondary/60 px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-surface-secondary"
      >
        <input
          id="task-today-focus"
          type="checkbox"
          checked={form.isTodayFocus}
          onChange={(e) => setForm((prev) => ({ ...prev, isTodayFocus: e.target.checked }))}
          className="size-4 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <span>Mark for Today&apos;s Focus on the Dashboard</span>
      </label>

      {/* 6. Optional collapsible description */}
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDescriptionOpen((prev) => !prev)}
            aria-expanded={descriptionOpen}
            aria-controls="task-description-panel"
            className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {descriptionOpen ? (
              <>
                <ChevronUp className="size-3.5" aria-hidden="true" />
                Hide description
              </>
            ) : (
              <>
                <Plus className="size-3.5" aria-hidden="true" />
                {hasDescriptionText ? 'Show description' : 'Add description'}
              </>
            )}
          </button>
          {!descriptionOpen && hasDescriptionText && (
            <span className="type-meta rounded-full bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-success dark:text-primary">
              Saved
            </span>
          )}
        </div>

        <div
          id="task-description-panel"
          aria-hidden={!descriptionOpen}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
            descriptionOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
        >
          <div className={cn('-m-1 overflow-hidden p-1', !descriptionOpen && 'invisible')}>
            <label htmlFor="task-description" className="sr-only">
              Description (optional)
            </label>
            <textarea
              id="task-description"
              rows={3}
              tabIndex={descriptionOpen ? 0 : -1}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Add notes, links, or details for this task..."
              className="flex w-full resize-none rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
            />
          </div>
        </div>
      </div>

      {editingRecurring && (
        <fieldset className="grid gap-2 rounded-lg border border-border bg-surface-secondary/50 p-3">
          <legend className="px-1 text-xs font-semibold text-foreground">Apply changes to</legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input
              type="radio"
              name="edit-scope"
              value="occurrence"
              checked={form.editScope === 'occurrence'}
              onChange={() => setForm((prev) => ({ ...prev, editScope: 'occurrence' }))}
              className="accent-primary"
            />
            This occurrence only
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input
              type="radio"
              name="edit-scope"
              value="series"
              checked={form.editScope === 'series'}
              onChange={() => setForm((prev) => ({ ...prev, editScope: 'series' }))}
              className="accent-primary"
            />
            This and future occurrences (history untouched)
          </label>
        </fieldset>
      )}

      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {mode === 'create' ? 'Create Task' : 'Save Changes'}
        </Button>
      </DialogFooter>
    </form>
  )
}
