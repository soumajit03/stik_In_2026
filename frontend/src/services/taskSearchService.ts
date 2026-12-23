import {
  TASK_CATEGORIES,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from '@/features/dashboard/types/dashboard'
import { PRIORITY_LABEL } from '@/features/tasks/data/taskMetadata'
import {
  addCalendarDays,
  isValidIsoDate,
  resolveTaskStatus,
  toLocalIsoDate,
} from '@/services/taskSelectors'

export type SearchEntityType = 'task' | 'note'

export type TaskSortField = 'createdAt' | 'dueDate' | 'priority' | 'title'
export type SortDirection = 'asc' | 'desc'
export type TaskGroupField = 'none' | 'status' | 'priority' | 'category' | 'dueDate'
export type DueDateFilter =
  'all' | 'overdue' | 'today' | 'tomorrow' | 'week' | 'noDueDate' | 'specific'

export interface TaskFilterCriteria {
  statuses?: readonly TaskStatus[]
  priorities?: readonly TaskPriority[]
  categories?: readonly string[]
  tags?: readonly string[]
  dueDate?: DueDateFilter
  /** Local ISO date (YYYY-MM-DD) used when `dueDate === 'specific'`. */
  specificDueDate?: string
}

/**
 * Search-engine-agnostic query contract designed to map cleanly onto both the
 * current local/mock engine and a future Spring Boot + Elasticsearch REST endpoint
 * (bool.must multi_match + bool.filter term/terms/range + sort + aggregations).
 */
export interface TaskSearchQuery {
  query?: string
  filters?: TaskFilterCriteria
  sortBy?: TaskSortField
  sortDirection?: SortDirection
  groupBy?: TaskGroupField
}

export interface TaskGroup {
  key: string
  label: string
  tasks: readonly TaskRecord[]
  tone: 'default' | 'success' | 'warning' | 'destructive'
}

export interface TaskSearchResult {
  items: readonly TaskRecord[]
  groups: readonly TaskGroup[]
  totalMatches: number
  activeMatches: number
  missedMatches: number
}

/**
 * Adapter contract decoupling React UI from the underlying search implementation.
 * Swap `localTaskSearchAdapter` for an async REST adapter backed by Spring Boot +
 * Elasticsearch during backend integration without rewriting page components.
 */
export interface SyncSearchAdapter<TItem, TQuery, TResult> {
  readonly name: string
  execute: (items: readonly TItem[], query: TQuery, referenceDate?: Date) => TResult
}

export interface AsyncSearchAdapter<TQuery, TResult> {
  readonly name: string
  readonly entityType: SearchEntityType
  execute: (query: TQuery, signal?: AbortSignal) => Promise<TResult>
}

export const DEFAULT_TASK_QUERY: Required<
  Pick<TaskSearchQuery, 'query' | 'sortBy' | 'sortDirection' | 'groupBy'>
> & { filters: Required<Pick<TaskFilterCriteria, 'dueDate'>> & TaskFilterCriteria } = {
  query: '',
  filters: {
    statuses: [],
    priorities: [],
    categories: [],
    tags: [],
    dueDate: 'all',
    specificDueDate: '',
  },
  sortBy: 'createdAt',
  sortDirection: 'desc',
  groupBy: 'none',
}

export const SORT_OPTIONS: ReadonlyArray<{ value: TaskSortField; label: string }> = [
  { value: 'createdAt', label: 'Created date' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'title', label: 'Title' },
] as const

export const GROUP_OPTIONS: ReadonlyArray<{ value: TaskGroupField; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'category', label: 'Category' },
  { value: 'dueDate', label: 'Due date' },
] as const

export const STATUS_FILTER_OPTIONS: ReadonlyArray<{ value: TaskStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
  { value: 'missed', label: 'Missed' },
] as const

export const DUE_DATE_FILTER_OPTIONS: ReadonlyArray<{ value: DueDateFilter; label: string }> = [
  { value: 'all', label: 'All dates' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'noDueDate', label: 'No due date' },
  { value: 'specific', label: 'Specific date' },
] as const

const PRIORITY_SORT_RANK: Record<TaskPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  easy: 4,
}

const STATUS_GROUP_ORDER: ReadonlyArray<{
  key: TaskStatus
  label: string
  tone: TaskGroup['tone']
}> = [
  { key: 'overdue', label: 'Overdue', tone: 'destructive' },
  { key: 'pending', label: 'Pending', tone: 'default' },
  { key: 'completed', label: 'Completed', tone: 'success' },
  { key: 'missed', label: 'Missed', tone: 'warning' },
]

const PRIORITY_GROUP_ORDER: ReadonlyArray<{
  key: TaskPriority
  label: string
  tone: TaskGroup['tone']
}> = [
  { key: 'critical', label: 'Critical', tone: 'destructive' },
  { key: 'high', label: 'High', tone: 'destructive' },
  { key: 'medium', label: 'Medium', tone: 'warning' },
  { key: 'low', label: 'Low', tone: 'success' },
  { key: 'easy', label: 'Easy (legacy)', tone: 'success' },
]

export function countActiveFilters(filters?: TaskFilterCriteria): number {
  if (!filters) return 0
  let count = 0
  if (filters.statuses?.length) count += filters.statuses.length
  if (filters.priorities?.length) count += filters.priorities.length
  if (filters.categories?.length) count += filters.categories.length
  if (filters.tags?.length) count += filters.tags.length
  if (filters.dueDate && filters.dueDate !== 'all') {
    if (filters.dueDate !== 'specific' || isValidIsoDate(filters.specificDueDate)) {
      count += 1
    }
  }
  return count
}

export function hasActiveSearchOrFilters(query: TaskSearchQuery): boolean {
  return Boolean(query.query?.trim()) || countActiveFilters(query.filters) > 0
}

/**
 * Multi-token, case-insensitive, partial-word match across title, description,
 * category, tags, and priority (both raw key and human label).
 */
export function matchesTaskSearch(task: TaskRecord, rawQuery: string | undefined): boolean {
  const trimmed = rawQuery?.trim().toLowerCase() ?? ''
  if (!trimmed) return true

  const tokens = trimmed.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true

  const searchable = [
    task.title,
    task.description ?? '',
    task.category,
    task.tags ? task.tags.join(' ') : '',
    task.priority,
    PRIORITY_LABEL[task.priority] ?? '',
  ]
    .join(' ')
    .toLowerCase()

  return tokens.every((token) => searchable.includes(token))
}

function matchesDueDateFilter(
  task: TaskRecord,
  dueDateFilter: DueDateFilter | undefined,
  specificDueDate: string | undefined,
  referenceDate: Date,
): boolean {
  if (!dueDateFilter || dueDateFilter === 'all') return true

  const hasValidDate = isValidIsoDate(task.dueDate)
  const todayIso = toLocalIsoDate(referenceDate)
  const tomorrowIso = addCalendarDays(referenceDate, 1)
  const weekEndIso = addCalendarDays(referenceDate, 7)

  switch (dueDateFilter) {
    case 'overdue':
      return resolveTaskStatus(task, referenceDate) === 'overdue'
    case 'today':
      return hasValidDate && task.dueDate === todayIso
    case 'tomorrow':
      return hasValidDate && task.dueDate === tomorrowIso
    case 'week':
      return hasValidDate && task.dueDate! >= todayIso && task.dueDate! <= weekEndIso
    case 'noDueDate':
      return !hasValidDate
    case 'specific':
      if (!isValidIsoDate(specificDueDate)) return true
      return hasValidDate && task.dueDate === specificDueDate
    default:
      return true
  }
}

/**
 * Applies faceted filters using OR semantics within each facet and AND semantics
 * across facets (matching Elasticsearch `bool.filter` + `terms` semantics).
 */
export function filterTasks(
  tasks: readonly TaskRecord[],
  filters?: TaskFilterCriteria,
  referenceDate: Date = new Date(),
): TaskRecord[] {
  if (!filters || countActiveFilters(filters) === 0) return [...tasks]

  const statusSet = filters.statuses?.length ? new Set(filters.statuses) : null
  const prioritySet = filters.priorities?.length ? new Set(filters.priorities) : null
  const categorySet = filters.categories?.length
    ? new Set(filters.categories.map((cat) => cat.trim().toLowerCase()))
    : null
  const tagSet = filters.tags?.length
    ? new Set(filters.tags.map((tag) => tag.trim().toLowerCase()))
    : null

  return tasks.filter((task) => {
    if (statusSet) {
      const derivedStatus = resolveTaskStatus(task, referenceDate)
      if (!statusSet.has(derivedStatus)) return false
    }

    if (prioritySet && !prioritySet.has(task.priority)) {
      return false
    }

    if (categorySet && !categorySet.has(task.category.trim().toLowerCase())) {
      return false
    }

    if (tagSet) {
      if (!task.tags || task.tags.length === 0) return false
      const hasMatch = task.tags.some((tag) => tagSet.has(tag.trim().toLowerCase()))
      if (!hasMatch) return false
    }

    if (!matchesDueDateFilter(task, filters.dueDate, filters.specificDueDate, referenceDate)) {
      return false
    }

    return true
  })
}

export function searchTasks(
  tasks: readonly TaskRecord[],
  rawQuery: string | undefined,
): TaskRecord[] {
  if (!rawQuery?.trim()) return [...tasks]
  return tasks.filter((task) => matchesTaskSearch(task, rawQuery))
}

function compareOptionalStrings(
  a: string | undefined,
  b: string | undefined,
  direction: SortDirection,
): number {
  const hasA = Boolean(a)
  const hasB = Boolean(b)
  if (!hasA && !hasB) return 0
  // Keep missing dates/timestamps at the end in both ascending and descending views.
  if (!hasA) return 1
  if (!hasB) return -1
  const diff = a!.localeCompare(b!)
  return direction === 'asc' ? diff : -diff
}

function parseTimestampMs(iso?: string): number | null {
  if (!iso) return null
  const ms = new Date(iso).getTime()
  return Number.isNaN(ms) ? null : ms
}

function compareCreatedAt(
  a: string | undefined,
  b: string | undefined,
  direction: SortDirection,
): number {
  const msA = parseTimestampMs(a)
  const msB = parseTimestampMs(b)
  if (msA === null && msB === null) return 0
  if (msA === null) return 1
  if (msB === null) return -1
  const diff = msA - msB
  return direction === 'asc' ? diff : -diff
}

function deterministicTieBreak(a: TaskRecord, b: TaskRecord): number {
  const dueDiff = compareOptionalStrings(
    isValidIsoDate(a.dueDate) ? a.dueDate : undefined,
    isValidIsoDate(b.dueDate) ? b.dueDate : undefined,
    'asc',
  )
  if (dueDiff !== 0) return dueDiff

  const priorityDiff = PRIORITY_SORT_RANK[a.priority] - PRIORITY_SORT_RANK[b.priority]
  if (priorityDiff !== 0) return priorityDiff

  const titleDiff = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  if (titleDiff !== 0) return titleDiff

  return a.id.localeCompare(b.id)
}

/**
 * Non-mutating, deterministic task sort supporting due date, priority,
 * creation date, and alphabetical title.
 */
export function sortTasks(
  tasks: readonly TaskRecord[],
  sortBy: TaskSortField = 'createdAt',
  sortDirection: SortDirection = 'desc',
): TaskRecord[] {
  return [...tasks].sort((a, b) => {
    let diff: number

    switch (sortBy) {
      case 'dueDate': {
        diff = compareOptionalStrings(
          isValidIsoDate(a.dueDate) ? a.dueDate : undefined,
          isValidIsoDate(b.dueDate) ? b.dueDate : undefined,
          sortDirection,
        )
        break
      }
      case 'priority': {
        // Ascending priority = Low -> Critical; descending = Critical -> Low.
        const rankDiff = PRIORITY_SORT_RANK[b.priority] - PRIORITY_SORT_RANK[a.priority]
        diff = sortDirection === 'asc' ? rankDiff : -rankDiff
        break
      }
      case 'createdAt': {
        diff = compareCreatedAt(a.createdAt, b.createdAt, sortDirection)
        break
      }
      case 'title': {
        const titleDiff = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
        diff = sortDirection === 'asc' ? titleDiff : -titleDiff
        break
      }
      default:
        diff = 0
    }

    if (diff !== 0) return diff
    return deterministicTieBreak(a, b)
  })
}

function getDueDateBucket(
  task: TaskRecord,
  referenceDate: Date,
): { key: string; label: string; order: number; tone: TaskGroup['tone'] } {
  if (!isValidIsoDate(task.dueDate)) {
    return { key: 'no-due-date', label: 'No Due Date', order: 5, tone: 'default' }
  }
  const todayIso = toLocalIsoDate(referenceDate)
  const tomorrowIso = addCalendarDays(referenceDate, 1)
  const weekEndIso = addCalendarDays(referenceDate, 7)

  if (resolveTaskStatus(task, referenceDate) === 'overdue') {
    return { key: 'overdue', label: 'Overdue', order: 0, tone: 'destructive' }
  }
  if (task.dueDate === todayIso) {
    return { key: 'today', label: 'Today', order: 1, tone: 'success' }
  }
  if (task.dueDate === tomorrowIso) {
    return { key: 'tomorrow', label: 'Tomorrow', order: 2, tone: 'default' }
  }
  if (task.dueDate! > tomorrowIso && task.dueDate! <= weekEndIso) {
    return { key: 'this-week', label: 'Next 7 Days', order: 3, tone: 'default' }
  }
  if (task.dueDate! > weekEndIso) {
    return { key: 'later', label: 'Later', order: 4, tone: 'default' }
  }
  // Completed or missed tasks with past due dates fall under Past / Completed dates.
  return { key: 'past', label: 'Past Dates', order: 6, tone: 'default' }
}

/**
 * Groups an already-sorted list of tasks without disturbing intra-group order.
 */
export function groupTasks(
  tasks: readonly TaskRecord[],
  groupBy: TaskGroupField = 'none',
  referenceDate: Date = new Date(),
): TaskGroup[] {
  if (groupBy === 'none' || tasks.length === 0) {
    return tasks.length === 0 ? [] : [{ key: 'all', label: 'All Tasks', tasks, tone: 'default' }]
  }

  if (groupBy === 'status') {
    const buckets = new Map<TaskStatus, TaskRecord[]>()
    for (const task of tasks) {
      const status = resolveTaskStatus(task, referenceDate)
      const list = buckets.get(status) ?? []
      list.push(task)
      buckets.set(status, list)
    }
    return STATUS_GROUP_ORDER.filter((meta) => buckets.has(meta.key)).map((meta) => ({
      key: meta.key,
      label: meta.label,
      tasks: buckets.get(meta.key)!,
      tone: meta.tone,
    }))
  }

  if (groupBy === 'priority') {
    const buckets = new Map<TaskPriority, TaskRecord[]>()
    for (const task of tasks) {
      const list = buckets.get(task.priority) ?? []
      list.push(task)
      buckets.set(task.priority, list)
    }
    return PRIORITY_GROUP_ORDER.filter((meta) => buckets.has(meta.key)).map((meta) => ({
      key: meta.key,
      label: meta.label,
      tasks: buckets.get(meta.key)!,
      tone: meta.tone,
    }))
  }

  if (groupBy === 'category') {
    const buckets = new Map<string, TaskRecord[]>()
    for (const task of tasks) {
      const label = task.category.trim() || 'Uncategorized'
      const list = buckets.get(label) ?? []
      list.push(task)
      buckets.set(label, list)
    }
    const builtInLower = new Map<string, number>(
      TASK_CATEGORIES.map((cat, idx) => [cat.toLowerCase(), idx]),
    )
    const keys = [...buckets.keys()].sort((a, b) => {
      const rankA = builtInLower.get(a.toLowerCase())
      const rankB = builtInLower.get(b.toLowerCase())
      if (rankA !== undefined && rankB !== undefined) return rankA - rankB
      if (rankA !== undefined) return -1
      if (rankB !== undefined) return 1
      return a.localeCompare(b, undefined, { sensitivity: 'base' })
    })
    return keys.map((key) => ({
      key: `cat-${key.toLowerCase()}`,
      label: key,
      tasks: buckets.get(key)!,
      tone: 'default' as const,
    }))
  }

  // Due date grouping
  const buckets = new Map<
    string,
    { label: string; order: number; tone: TaskGroup['tone']; tasks: TaskRecord[] }
  >()
  for (const task of tasks) {
    const bucket = getDueDateBucket(task, referenceDate)
    const existing = buckets.get(bucket.key)
    if (existing) {
      existing.tasks.push(task)
    } else {
      buckets.set(bucket.key, {
        label: bucket.label,
        order: bucket.order,
        tone: bucket.tone,
        tasks: [task],
      })
    }
  }
  return [...buckets.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, value]) => ({
      key,
      label: value.label,
      tasks: value.tasks,
      tone: value.tone,
    }))
}

export function collectCategoryOptions(tasks: readonly TaskRecord[]): string[] {
  const seen = new Set<string>(TASK_CATEGORIES.map((cat) => cat.toLowerCase()))
  const legacy: string[] = []
  for (const task of tasks) {
    const trimmed = task.category.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    legacy.push(trimmed)
  }
  legacy.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
  return [...TASK_CATEGORIES, ...legacy]
}

export function executeTaskQuery(
  tasks: readonly TaskRecord[],
  query: TaskSearchQuery,
  referenceDate: Date = new Date(),
): TaskSearchResult {
  const searched = searchTasks(tasks, query.query)
  const filtered = filterTasks(searched, query.filters, referenceDate)
  const sorted = sortTasks(filtered, query.sortBy ?? 'createdAt', query.sortDirection ?? 'desc')
  const groups = groupTasks(sorted, query.groupBy ?? 'none', referenceDate)

  let missedMatches = 0
  for (const task of sorted) {
    if (task.isMissed) missedMatches += 1
  }

  return {
    items: sorted,
    groups,
    totalMatches: sorted.length,
    activeMatches: sorted.length - missedMatches,
    missedMatches,
  }
}

export const localTaskSearchAdapter: SyncSearchAdapter<
  TaskRecord,
  TaskSearchQuery,
  TaskSearchResult
> = {
  name: 'local-mock',
  execute: executeTaskQuery,
}

export const taskSearchService = {
  adapter: localTaskSearchAdapter,
  searchTasks,
  filterTasks,
  sortTasks,
  groupTasks,
  executeTaskQuery,
  countActiveFilters,
  hasActiveSearchOrFilters,
  collectCategoryOptions,
} as const
