import { useState } from 'react'
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CustomSelect } from '@/components/ui/custom-select'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import {
  PRIORITY_OPTIONS,
  TASK_CATEGORIES,
  type TaskPriority,
  type TaskStatus,
} from '@/features/dashboard/types/dashboard'
import { PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import {
  DUE_DATE_FILTER_OPTIONS,
  GROUP_OPTIONS,
  SORT_OPTIONS,
  STATUS_FILTER_OPTIONS,
  countActiveFilters,
  type DueDateFilter,
  type SortDirection,
  type TaskFilterCriteria,
  type TaskGroupField,
  type TaskSortField,
} from '@/services/taskSearchService'
import { cn } from '@/utils/cn'

interface TaskToolbarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  filters: TaskFilterCriteria
  onFiltersChange: (next: TaskFilterCriteria) => void
  sortBy: TaskSortField
  sortDirection: SortDirection
  onSortByChange: (field: TaskSortField) => void
  onSortDirectionToggle: () => void
  groupBy: TaskGroupField
  onGroupByChange: (field: TaskGroupField) => void
  onClearAll: () => void
  categoryOptions: readonly string[]
  tagOptions: readonly string[]
  hasLegacyEasy: boolean
  resultSummary: string
}

const FILTER_PANEL_ID = 'task-filters-panel'

function toggleInList<T extends string>(list: readonly T[] | undefined, value: T): T[] {
  const current = list ?? []
  const exists = current.some((item) => item.toLowerCase() === value.toLowerCase())
  if (exists) {
    return current.filter((item) => item.toLowerCase() !== value.toLowerCase())
  }
  return [...current, value]
}

function FilterChip({
  label,
  active,
  onClick,
  ariaLabel,
}: {
  label: string
  active: boolean
  onClick: () => void
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
        active
          ? 'border-primary/40 bg-primary-subtle text-success dark:text-primary'
          : 'border-border bg-surface text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground',
      )}
    >
      {label}
    </button>
  )
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge variant="brand" className="gap-1 py-0.5 pl-2 pr-1 text-[11px]">
      <span className="max-w-[180px] truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="inline-flex size-4 items-center justify-center rounded-full outline-none hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </Badge>
  )
}

export function TaskToolbar({
  searchQuery,
  onSearchChange,
  filters,
  onFiltersChange,
  sortBy,
  sortDirection,
  onSortByChange,
  onSortDirectionToggle,
  groupBy,
  onGroupByChange,
  onClearAll,
  categoryOptions,
  tagOptions,
  hasLegacyEasy,
  resultSummary,
}: TaskToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  const activeFilterCount = countActiveFilters(filters)
  const hasAnyActive = Boolean(searchQuery.trim()) || activeFilterCount > 0

  const priorityOptions = hasLegacyEasy
    ? [...PRIORITY_OPTIONS, { value: 'easy' as TaskPriority, label: 'Easy (legacy)' }]
    : PRIORITY_OPTIONS

  const statusLabelMap: Record<TaskStatus, string> = {
    pending: 'Pending',
    overdue: 'Overdue',
    completed: 'Completed',
    missed: 'Missed',
  }

  const dueDateLabelMap: Record<DueDateFilter, string> = {
    all: 'All dates',
    overdue: 'Overdue',
    today: 'Today',
    tomorrow: 'Tomorrow',
    week: 'Next 7 days',
    noDueDate: 'No due date',
    specific: filters.specificDueDate ? `On ${filters.specificDueDate}` : 'Specific date',
  }

  const sortDirectionLabel =
    sortDirection === 'asc'
      ? `Sort ascending (${sortBy === 'title' ? 'A to Z' : 'oldest/lowest first'}). Switch to descending.`
      : `Sort descending (${sortBy === 'title' ? 'Z to A' : 'newest/highest first'}). Switch to ascending.`

  return (
    <div className="mb-3 shrink-0 space-y-2.5 lg:mb-0">
      {/* Row 1: Search + Compact controls */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks, descriptions, tags, categories..."
            aria-label="Search tasks"
            className={cn(
              'h-9 pl-9 [&::-webkit-search-cancel-button]:hidden',
              searchQuery ? 'pr-9' : 'pr-3',
            )}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            aria-controls={FILTER_PANEL_ID}
            className={cn(
              'h-9 gap-1.5 px-3',
              activeFilterCount > 0 && 'border-primary/40 bg-primary-subtle/60',
            )}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>

          <div className="flex items-center gap-1">
            <CustomSelect
              value={sortBy}
              onValueChange={onSortByChange}
              options={SORT_OPTIONS}
              aria-label="Sort tasks by"
              className="h-9 w-[132px] text-xs sm:w-[138px]"
              contentClassName="w-[160px]"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onSortDirectionToggle}
              aria-label={sortDirectionLabel}
              title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
              className="size-9 shrink-0"
            >
              {sortDirection === 'asc' ? (
                <ArrowUpNarrowWide className="size-4" aria-hidden="true" />
              ) : (
                <ArrowDownWideNarrow className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Layers className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
            <CustomSelect
              value={groupBy}
              onValueChange={onGroupByChange}
              options={GROUP_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.value === 'none' ? 'No group' : `By ${opt.label.toLowerCase()}`,
              }))}
              aria-label="Group tasks by"
              className="h-9 w-[126px] text-xs sm:w-[132px]"
              contentClassName="w-[160px]"
            />
          </div>
        </div>
      </div>

      {/* Expandable Filter Panel (collapsed by default to keep toolbar uncluttered) */}
      <div
        id={FILTER_PANEL_ID}
        aria-hidden={!filtersOpen}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
          filtersOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className={cn('overflow-hidden', !filtersOpen && 'invisible')}>
          <div className="grid gap-3 rounded-xl border border-border bg-surface p-3.5 sm:grid-cols-2 lg:p-4">
            {/* Status */}
            <fieldset className="grid gap-1.5">
              <legend className="text-xs font-semibold text-foreground">Status</legend>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <FilterChip
                    key={opt.value}
                    label={opt.label}
                    active={Boolean(filters.statuses?.includes(opt.value))}
                    onClick={() =>
                      onFiltersChange({
                        ...filters,
                        statuses: toggleInList(filters.statuses, opt.value),
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>

            {/* Priority */}
            <fieldset className="grid gap-1.5">
              <legend className="text-xs font-semibold text-foreground">Priority</legend>
              <div className="flex flex-wrap gap-1.5">
                {priorityOptions.map((opt) => (
                  <FilterChip
                    key={opt.value}
                    label={opt.label}
                    active={Boolean(filters.priorities?.includes(opt.value))}
                    onClick={() =>
                      onFiltersChange({
                        ...filters,
                        priorities: toggleInList(filters.priorities, opt.value),
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>

            {/* Category */}
            <fieldset className="grid gap-1.5">
              <legend className="text-xs font-semibold text-foreground">Category</legend>
              <div className="flex flex-wrap gap-1.5">
                {categoryOptions.map((cat) => {
                  const isLegacy = !TASK_CATEGORIES.includes(
                    cat as (typeof TASK_CATEGORIES)[number],
                  )
                  const active = Boolean(
                    filters.categories?.some((c) => c.toLowerCase() === cat.toLowerCase()),
                  )
                  return (
                    <FilterChip
                      key={cat}
                      label={isLegacy ? `${cat} (legacy)` : cat}
                      active={active}
                      onClick={() =>
                        onFiltersChange({
                          ...filters,
                          categories: toggleInList(filters.categories, cat),
                        })
                      }
                    />
                  )
                })}
              </div>
            </fieldset>

            {/* Due date */}
            <fieldset className="grid gap-1.5">
              <legend className="text-xs font-semibold text-foreground">Due date</legend>
              <div className="flex flex-wrap gap-1.5">
                {DUE_DATE_FILTER_OPTIONS.map((opt) => (
                  <FilterChip
                    key={opt.value}
                    label={opt.label}
                    active={(filters.dueDate ?? 'all') === opt.value}
                    onClick={() =>
                      onFiltersChange({
                        ...filters,
                        dueDate: opt.value,
                        specificDueDate:
                          opt.value === 'specific' ? (filters.specificDueDate ?? '') : '',
                      })
                    }
                  />
                ))}
              </div>
              {filters.dueDate === 'specific' && (
                <div className="mt-1 max-w-[220px]">
                  <DatePicker
                    id="filter-specific-date"
                    value={filters.specificDueDate ?? ''}
                    onChange={(nextDate) =>
                      onFiltersChange({
                        ...filters,
                        dueDate: 'specific',
                        specificDueDate: nextDate,
                      })
                    }
                    placeholder="Pick a due date"
                  />
                </div>
              )}
            </fieldset>

            {/* Tags */}
            {tagOptions.length > 0 && (
              <fieldset className="grid gap-1.5 sm:col-span-2">
                <legend className="text-xs font-semibold text-foreground">Tags</legend>
                <div className="flex flex-wrap gap-1.5">
                  {tagOptions.map((tag) => {
                    const active = Boolean(
                      filters.tags?.some((t) => t.toLowerCase() === tag.toLowerCase()),
                    )
                    return (
                      <FilterChip
                        key={tag}
                        label={tag}
                        active={active}
                        onClick={() =>
                          onFiltersChange({
                            ...filters,
                            tags: toggleInList(filters.tags, tag),
                          })
                        }
                      />
                    )
                  })}
                </div>
              </fieldset>
            )}

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 sm:col-span-2">
              <span className="type-meta">{resultSummary}</span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onFiltersChange({
                      statuses: [],
                      priorities: [],
                      categories: [],
                      tags: [],
                      dueDate: 'all',
                      specificDueDate: '',
                    })
                  }
                  disabled={activeFilterCount === 0}
                  className="h-8 text-xs"
                >
                  Clear filters
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFiltersOpen(false)}
                  className="h-8 text-xs"
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Active filter indicators + result count */}
      {hasAnyActive && (
        <div className="flex flex-wrap items-center gap-1.5">
          {searchQuery.trim() && (
            <ActiveChip
              label={`Search: "${searchQuery.trim()}"`}
              onRemove={() => onSearchChange('')}
            />
          )}
          {filters.statuses?.map((status) => (
            <ActiveChip
              key={`st-${status}`}
              label={`Status: ${statusLabelMap[status]}`}
              onRemove={() =>
                onFiltersChange({
                  ...filters,
                  statuses: filters.statuses?.filter((s) => s !== status),
                })
              }
            />
          ))}
          {filters.priorities?.map((priority) => (
            <ActiveChip
              key={`pr-${priority}`}
              label={`Priority: ${PRIORITY_LABEL[priority]}`}
              onRemove={() =>
                onFiltersChange({
                  ...filters,
                  priorities: filters.priorities?.filter((p) => p !== priority),
                })
              }
            />
          ))}
          {filters.categories?.map((cat) => (
            <ActiveChip
              key={`cat-${cat}`}
              label={`Category: ${cat}`}
              onRemove={() =>
                onFiltersChange({
                  ...filters,
                  categories: filters.categories?.filter(
                    (c) => c.toLowerCase() !== cat.toLowerCase(),
                  ),
                })
              }
            />
          ))}
          {filters.tags?.map((tag) => (
            <ActiveChip
              key={`tag-${tag}`}
              label={`Tag: ${tag}`}
              onRemove={() =>
                onFiltersChange({
                  ...filters,
                  tags: filters.tags?.filter((t) => t.toLowerCase() !== tag.toLowerCase()),
                })
              }
            />
          ))}
          {filters.dueDate && filters.dueDate !== 'all' && (
            <ActiveChip
              label={`Due: ${dueDateLabelMap[filters.dueDate]}`}
              onRemove={() =>
                onFiltersChange({
                  ...filters,
                  dueDate: 'all',
                  specificDueDate: '',
                })
              }
            />
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="h-6 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
          >
            Clear all
          </Button>
          <span className="type-meta ml-auto">{resultSummary}</span>
        </div>
      )}
    </div>
  )
}
