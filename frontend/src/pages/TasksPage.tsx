import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarX2, CheckSquare, ChevronDown, ChevronUp, Plus, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type {
  CreateTaskInput,
  EditScope,
  TaskRecord,
  UpdateTaskInput,
} from '@/features/dashboard/types/dashboard'
import { DeleteTaskDialog } from '@/features/tasks/components/DeleteTaskDialog'
import { TaskDetailsDialog } from '@/features/tasks/components/TaskDetailsDialog'
import { TaskFormDialog } from '@/features/tasks/components/TaskFormDialog'
import { TaskListItem } from '@/features/tasks/components/TaskListItem'
import { TaskToolbar } from '@/features/tasks/components/TaskToolbar'
import { useTasks } from '@/hooks/useDashboardData'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { calculateDashboardStats } from '@/services/taskSelectors'
import {
  DEFAULT_TASK_QUERY,
  collectCategoryOptions,
  hasActiveSearchOrFilters,
  taskSearchService,
  type SortDirection,
  type TaskFilterCriteria,
  type TaskGroup,
  type TaskGroupField,
  type TaskSortField,
} from '@/services/taskSearchService'
import { getAvailableTags, taskService } from '@/services/taskService'
import { cn } from '@/utils/cn'

const GROUP_DOT_TONE: Record<TaskGroup['tone'], string> = {
  default: 'bg-muted-foreground',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
}

const DEFAULT_SORT_DIRECTION: Record<TaskSortField, SortDirection> = {
  createdAt: 'desc',
  dueDate: 'asc',
  priority: 'desc',
  title: 'asc',
}

export function TasksPage() {
  const tasks = useTasks()
  const stats = useMemo(() => calculateDashboardStats(tasks), [tasks])

  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput, 180)
  const effectiveSearch = searchInput.trim() === '' ? '' : debouncedSearch

  const [filters, setFilters] = useState<TaskFilterCriteria>(DEFAULT_TASK_QUERY.filters)
  const [sortBy, setSortBy] = useState<TaskSortField>(DEFAULT_TASK_QUERY.sortBy)
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    DEFAULT_TASK_QUERY.sortDirection,
  )
  const [groupBy, setGroupBy] = useState<TaskGroupField>(DEFAULT_TASK_QUERY.groupBy)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  const [missedExpanded, setMissedExpanded] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null)

  const [viewingTask, setViewingTask] = useState<TaskRecord | null>(null)
  const [deletingTask, setDeletingTask] = useState<TaskRecord | null>(null)

  const createBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)
  const suppressRestoreRef = useRef(false)

  useEffect(() => {
    void taskService.reconcileWithLock()
  }, [])

  const categoryOptions = useMemo(() => collectCategoryOptions(tasks), [tasks])
  const tagOptions = useMemo(() => getAvailableTags(tasks), [tasks])
  const hasLegacyEasy = useMemo(() => tasks.some((task) => task.priority === 'easy'), [tasks])

  const searchQuery = useMemo(
    () => ({
      query: effectiveSearch,
      filters,
      sortBy,
      sortDirection,
      groupBy,
    }),
    [effectiveSearch, filters, sortBy, sortDirection, groupBy],
  )

  const isFiltered = useMemo(
    () => hasActiveSearchOrFilters({ query: searchInput, filters }),
    [searchInput, filters],
  )
  const statusIncludesMissed = Boolean(filters.statuses?.includes('missed'))
  const includeMissedInline = statusIncludesMissed || groupBy === 'status'

  const queryResult = useMemo(
    () => taskSearchService.adapter.execute(tasks, searchQuery),
    [tasks, searchQuery],
  )

  const mainGroups = useMemo<readonly TaskGroup[]>(() => {
    if (includeMissedInline) return queryResult.groups
    return queryResult.groups
      .map((group) => ({
        ...group,
        tasks: group.tasks.filter((task) => !task.isMissed),
      }))
      .filter((group) => group.tasks.length > 0)
  }, [queryResult.groups, includeMissedInline])

  const mainMatchCount = useMemo(
    () => mainGroups.reduce((sum, group) => sum + group.tasks.length, 0),
    [mainGroups],
  )

  const missedTasks = useMemo(() => {
    if (includeMissedInline) return []
    return queryResult.items
      .filter((task) => Boolean(task.isMissed))
      .sort((a, b) =>
        (b.occurrenceDate ?? b.dueDate ?? '').localeCompare(a.occurrenceDate ?? a.dueDate ?? ''),
      )
  }, [queryResult.items, includeMissedInline])

  const totalMatchesLabel = includeMissedInline ? queryResult.totalMatches : mainMatchCount
  const totalScopeCount = includeMissedInline ? tasks.length : stats.total - stats.missed
  const resultSummary = isFiltered
    ? `Showing ${queryResult.totalMatches} of ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`
    : `${totalMatchesLabel} ${totalMatchesLabel === 1 ? 'task' : 'tasks'} shown`

  const showMissedAutoExpanded = isFiltered && missedTasks.length > 0
  const isMissedOpen = missedExpanded || showMissedAutoExpanded

  const handleSortByChange = (nextField: TaskSortField) => {
    setSortBy(nextField)
    setSortDirection(DEFAULT_SORT_DIRECTION[nextField])
  }

  const handleClearAll = () => {
    setSearchInput('')
    setFilters(DEFAULT_TASK_QUERY.filters)
  }

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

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

  const openCreate = () => {
    rememberTrigger()
    setFormMode('create')
    setEditingTask(null)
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
      taskService.createTask(data as CreateTaskInput)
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

  const showWorkspaceEmpty = totalScopeCount === 0 && !isFiltered
  const showNoMatchesEmpty = mainMatchCount === 0 && !showWorkspaceEmpty

  return (
    <div className="mx-auto w-full max-w-5xl px-[var(--space-page-x)] py-[var(--space-page-y)] lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:gap-3.5 lg:px-6 lg:py-5">
      <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:mb-0">
        <div className="min-w-0">
          <h2 className="type-page-title text-foreground">My Tasks</h2>
          <p className="type-secondary mt-1">
            {stats.total - stats.missed} {stats.total - stats.missed === 1 ? 'task' : 'tasks'} ·{' '}
            {stats.pending + stats.overdue} active · {stats.completed} completed
            {stats.missed > 0 ? ` · ${stats.missed} missed` : ''}
          </p>
        </div>
        <Button ref={createBtnRef} type="button" onClick={openCreate} className="w-full sm:w-auto">
          <Plus aria-hidden="true" />
          Create Task
        </Button>
      </div>

      <TaskToolbar
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        filters={filters}
        onFiltersChange={setFilters}
        sortBy={sortBy}
        sortDirection={sortDirection}
        onSortByChange={handleSortByChange}
        onSortDirectionToggle={() => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
        groupBy={groupBy}
        onGroupByChange={(field) => {
          setGroupBy(field)
          setCollapsedGroups({})
        }}
        onClearAll={handleClearAll}
        categoryOptions={categoryOptions}
        tagOptions={tagOptions}
        hasLegacyEasy={hasLegacyEasy}
        resultSummary={resultSummary}
      />

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {showWorkspaceEmpty ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary-subtle text-success dark:text-primary">
              <CheckSquare className="size-6" aria-hidden="true" />
            </div>
            <h3 className="type-section-title text-foreground">No active tasks</h3>
            <p className="type-secondary mt-1.5 max-w-sm">
              Create your first task to start organizing your priorities and tracking deadlines.
            </p>
            <Button type="button" onClick={openCreate} className="mt-5">
              <Plus aria-hidden="true" />
              Create Task
            </Button>
          </div>
        ) : showNoMatchesEmpty ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-surface-secondary text-muted-foreground">
              <SearchX className="size-6" aria-hidden="true" />
            </div>
            <h3 className="type-section-title text-foreground">No matching tasks</h3>
            <p className="type-secondary mt-1.5 max-w-sm">
              {missedTasks.length > 0
                ? `${missedTasks.length} matching ${missedTasks.length === 1 ? 'task is' : 'tasks are'} in Missed History below.`
                : 'No tasks match your current search or filter criteria.'}
            </p>
            {isFiltered && (
              <Button type="button" variant="outline" onClick={handleClearAll} className="mt-4">
                Clear search &amp; filters
              </Button>
            )}
          </div>
        ) : groupBy === 'none' ? (
          <ul className="divide-y divide-border overflow-y-auto">
            {mainGroups[0]?.tasks.map((task) => (
              <TaskListItem
                key={task.id}
                task={task}
                onView={openView}
                onEdit={openEdit}
                onDelete={openDelete}
                onToggleComplete={task.isMissed ? undefined : handleToggleComplete}
              />
            ))}
          </ul>
        ) : (
          <div className="divide-y divide-border overflow-y-auto">
            {mainGroups.map((group) => {
              const isCollapsed = Boolean(collapsedGroups[group.key])
              const panelId = `task-group-${group.key}`
              return (
                <section key={group.key} aria-label={`${group.label} tasks`}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    aria-expanded={!isCollapsed}
                    aria-controls={panelId}
                    className="flex w-full items-center justify-between gap-3 bg-surface-secondary/50 px-4 py-2.5 text-left transition-colors outline-none hover:bg-surface-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn('size-2 shrink-0 rounded-full', GROUP_DOT_TONE[group.tone])}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold uppercase tracking-wide text-foreground">
                        {group.label}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface px-1.5 text-[11px] font-semibold leading-none text-muted-foreground">
                        {group.tasks.length}
                      </span>
                      {isCollapsed ? (
                        <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <ul id={panelId} className="divide-y divide-border border-t border-border">
                      {group.tasks.map((task) => (
                        <TaskListItem
                          key={task.id}
                          task={task}
                          onView={openView}
                          onEdit={openEdit}
                          onDelete={openDelete}
                          onToggleComplete={task.isMissed ? undefined : handleToggleComplete}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </Card>

      {missedTasks.length > 0 && (
        <Card className="mt-4 flex shrink-0 flex-col overflow-hidden lg:mt-0 lg:max-h-[38%]">
          <button
            type="button"
            onClick={() => setMissedExpanded((prev) => !prev)}
            aria-expanded={isMissedOpen}
            aria-controls="missed-history-panel"
            aria-label={`${isMissedOpen ? 'Collapse' : 'Expand'} Missed History (${missedTasks.length} ${
              missedTasks.length === 1 ? 'task' : 'tasks'
            })`}
            className="flex w-full shrink-0 items-center justify-between gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-surface-secondary/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <CalendarX2 className="size-4 shrink-0 text-warning" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground">Missed History</h3>
                <p className="type-meta truncate">
                  {isFiltered
                    ? 'Matching missed recurring occurrences'
                    : 'Expired Low/Medium recurring occurrences preserved for review'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning/15 px-1.5 text-[11px] font-semibold leading-none text-warning">
                {missedTasks.length}
              </span>
              {isMissedOpen ? (
                <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
              )}
            </div>
          </button>

          {isMissedOpen && (
            <ul
              id="missed-history-panel"
              className="max-h-72 divide-y divide-border overflow-y-auto border-t border-border"
            >
              {missedTasks.map((task) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  onView={openView}
                  onEdit={openEdit}
                  onDelete={openDelete}
                />
              ))}
            </ul>
          )}
        </Card>
      )}

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialTask={editingTask}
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
