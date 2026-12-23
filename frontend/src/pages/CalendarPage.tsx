import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DayAgendaView } from '@/features/calendar/components/DayAgendaView'
import { MonthView } from '@/features/calendar/components/MonthView'
import { WeekView } from '@/features/calendar/components/WeekView'
import {
  countUndatedTasks,
  formatCalendarHeading,
  groupTasksByDate,
  shiftCalendarAnchor,
  type CalendarViewMode,
} from '@/features/calendar/utils/calendarUtils'
import type {
  CreateTaskInput,
  EditScope,
  TaskRecord,
  UpdateTaskInput,
} from '@/features/dashboard/types/dashboard'
import { DeleteTaskDialog } from '@/features/tasks/components/DeleteTaskDialog'
import { TaskDetailsDialog } from '@/features/tasks/components/TaskDetailsDialog'
import { TaskFormDialog } from '@/features/tasks/components/TaskFormDialog'
import { useTasks } from '@/hooks/useDashboardData'
import { toLocalIsoDate } from '@/services/taskSelectors'
import { taskService } from '@/services/taskService'
import { cn } from '@/utils/cn'

const VIEW_MODES: ReadonlyArray<{ value: CalendarViewMode; label: string }> = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
] as const

export function CalendarPage() {
  const tasks = useTasks()
  const todayIso = toLocalIsoDate()

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month')
  const [anchorIso, setAnchorIso] = useState<string>(todayIso)
  const [selectedDate, setSelectedDate] = useState<string>(todayIso)

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null)
  const [prefillDate, setPrefillDate] = useState<string>(todayIso)

  const [viewingTask, setViewingTask] = useState<TaskRecord | null>(null)
  const [deletingTask, setDeletingTask] = useState<TaskRecord | null>(null)

  const createBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)
  const suppressRestoreRef = useRef(false)

  useEffect(() => {
    void taskService.reconcileWithLock()
  }, [])

  const tasksByDate = useMemo(() => groupTasksByDate(tasks), [tasks])
  const undatedCount = useMemo(() => countUndatedTasks(tasks), [tasks])
  const heading = useMemo(() => formatCalendarHeading(anchorIso, viewMode), [anchorIso, viewMode])

  const rememberTrigger = () => {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body) {
      lastTriggerRef.current = active
    }
  }

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault()
    if (suppressRestoreRef.current) {
      suppressRestoreRef.current = false
      return
    }
    const target = lastTriggerRef.current
    if (target && target.isConnected) {
      target.focus()
    } else if (createBtnRef.current && createBtnRef.current.isConnected) {
      createBtnRef.current.focus()
    }
    lastTriggerRef.current = null
  }

  const handleNavigate = (delta: number) => {
    const nextAnchor = shiftCalendarAnchor(anchorIso, viewMode, delta)
    setAnchorIso(nextAnchor)
    if (viewMode === 'day') {
      setSelectedDate(nextAnchor)
    }
  }

  const handleToday = () => {
    setAnchorIso(todayIso)
    setSelectedDate(todayIso)
  }

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso)
    setAnchorIso(iso)
  }

  const handleOpenDayView = (iso: string) => {
    setSelectedDate(iso)
    setAnchorIso(iso)
    setViewMode('day')
  }

  const openCreate = (dateIso: string = selectedDate) => {
    rememberTrigger()
    setFormMode('create')
    setEditingTask(null)
    setPrefillDate(dateIso)
    setFormOpen(true)
  }

  const openView = (task: TaskRecord) => {
    rememberTrigger()
    setViewingTask(task)
  }

  const openEdit = (task: TaskRecord) => {
    if (viewingTask) {
      suppressRestoreRef.current = true
    } else {
      rememberTrigger()
    }
    setViewingTask(null)
    setFormMode('edit')
    setEditingTask(task)
    setFormOpen(true)
  }

  const openDelete = (task: TaskRecord) => {
    if (viewingTask) {
      suppressRestoreRef.current = true
    } else {
      rememberTrigger()
    }
    setViewingTask(null)
    setDeletingTask(task)
  }

  const handleToggleComplete = (task: TaskRecord) => {
    const updated = taskService.toggleTaskCompletion(task.id)
    if (viewingTask?.id === task.id) {
      setViewingTask(updated)
    }
  }

  const handleFormSubmit = (data: CreateTaskInput | UpdateTaskInput, scope?: EditScope) => {
    if (formMode === 'create') {
      const created = taskService.createTask(data as CreateTaskInput)
      if (created.dueDate) {
        setSelectedDate(created.dueDate)
        setAnchorIso(created.dueDate)
      }
    } else if (editingTask) {
      taskService.updateTask(editingTask.id, data as UpdateTaskInput, scope ?? 'occurrence')
    }
    setFormOpen(false)
    setEditingTask(null)
  }

  const handleConfirmDelete = (task: TaskRecord, mode: 'occurrence' | 'series') => {
    taskService.deleteTask(task.id, mode)
    setDeletingTask(null)
  }

  const modeNoun = viewMode === 'month' ? 'month' : viewMode === 'week' ? 'week' : 'day'

  return (
    <div className="mx-auto w-full max-w-[1600px] px-[var(--space-page-x)] py-[var(--space-page-y)] lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:gap-3.5 lg:px-6 lg:py-4">
      {/* Header row */}
      <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:mb-0">
        <div className="min-w-0">
          <h2 className="type-page-title text-foreground">Calendar</h2>
          <p className="type-secondary mt-1">
            View scheduled tasks by month, week, or day.
            {undatedCount > 0 && (
              <>
                {' '}
                <Link to="/tasks" className="text-success hover:underline dark:text-primary">
                  {undatedCount} undated {undatedCount === 1 ? 'task' : 'tasks'} in My Tasks
                </Link>
              </>
            )}
          </p>
        </div>

        <Button
          ref={createBtnRef}
          type="button"
          onClick={() => openCreate(selectedDate)}
          className="w-full sm:w-auto"
        >
          <Plus aria-hidden="true" />
          Create Task
        </Button>
      </div>

      {/* Calendar navigation & view switcher */}
      <div className="mb-3 flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between lg:mb-0">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleToday} className="h-9">
            Today
          </Button>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleNavigate(-1)}
              aria-label={`Previous ${modeNoun}`}
              className="size-9"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleNavigate(1)}
              aria-label={`Next ${modeNoun}`}
              className="size-9"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <h3
            data-testid="calendar-heading"
            className="ml-1 min-w-0 text-base font-semibold tracking-tight text-foreground sm:text-lg"
          >
            {heading}
          </h3>
        </div>

        <div
          role="group"
          aria-label="Calendar view mode"
          className="inline-flex w-full shrink-0 rounded-lg border border-border bg-surface-secondary/50 p-0.5 sm:w-auto"
        >
          {VIEW_MODES.map((option) => {
            const active = viewMode === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setViewMode(option.value)}
                aria-pressed={active}
                className={cn(
                  'flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors outline-none sm:flex-none',
                  'focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-surface text-foreground shadow-[var(--shadow-xs)]'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main calendar card */}
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {viewMode === 'month' && (
          <MonthView
            anchorIso={anchorIso}
            selectedDate={selectedDate}
            todayIso={todayIso}
            tasksByDate={tasksByDate}
            onSelectDate={handleSelectDate}
            onSelectTask={openView}
            onToggleComplete={handleToggleComplete}
            onCreateForDate={openCreate}
          />
        )}

        {viewMode === 'week' && (
          <WeekView
            anchorIso={anchorIso}
            selectedDate={selectedDate}
            todayIso={todayIso}
            tasksByDate={tasksByDate}
            onSelectDate={handleSelectDate}
            onOpenDayView={handleOpenDayView}
            onSelectTask={openView}
            onToggleComplete={handleToggleComplete}
            onCreateForDate={openCreate}
          />
        )}

        {viewMode === 'day' && (
          <DayAgendaView
            dateIso={selectedDate}
            tasks={tasksByDate.get(selectedDate) ?? []}
            isToday={selectedDate === todayIso}
            onSelectTask={openView}
            onToggleComplete={handleToggleComplete}
            onCreateForDate={openCreate}
          />
        )}
      </Card>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialTask={editingTask}
        defaultDueDate={formMode === 'create' ? prefillDate : undefined}
        onSubmit={handleFormSubmit}
        onCloseAutoFocus={handleCloseAutoFocus}
      />

      <TaskDetailsDialog
        task={viewingTask}
        open={Boolean(viewingTask)}
        onOpenChange={(open) => {
          if (!open) setViewingTask(null)
        }}
        onEdit={openEdit}
        onDelete={openDelete}
        onToggleComplete={handleToggleComplete}
        onCloseAutoFocus={handleCloseAutoFocus}
      />

      <DeleteTaskDialog
        task={deletingTask}
        open={Boolean(deletingTask)}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null)
        }}
        onConfirm={handleConfirmDelete}
        onCloseAutoFocus={handleCloseAutoFocus}
      />
    </div>
  )
}
