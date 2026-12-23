import { MOCK_RECENT_ACTIVITY, createMockTasks } from '@/features/dashboard/data/dashboardMockData'
import type {
  ActivityItem,
  ActivityType,
  CreateTaskInput,
  EditScope,
  RecurrenceFrequency,
  TaskPriority,
  TaskRecord,
  UpdateTaskInput,
} from '@/features/dashboard/types/dashboard'
import {
  VALID_RECURRENCE_FREQUENCIES,
  getDeterministicOccurrenceId,
  reconcileRecurringTasks,
  type RecurrenceStateMap,
} from '@/services/recurrenceEngine'
import { isValidIsoDate, toLocalIsoDate } from '@/services/taskSelectors'

const TASKS_STORAGE_KEY = 'stikin-tasks-v1'
const ACTIVITIES_STORAGE_KEY = 'stikin-activities-v1'
const RECURRENCE_STATE_STORAGE_KEY = 'stikin-recurrence-state-v1'

const VALID_PRIORITIES: ReadonlySet<string> = new Set(['easy', 'low', 'medium', 'high', 'critical'])
const VALID_ACTIVITY_TYPES: ReadonlySet<string> = new Set([
  'task_completed',
  'task_created',
  'task_updated',
  'task_deleted',
  'task_missed',
  'series_stopped',
  'note_created',
  'deadline_updated',
])

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export class TaskValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TaskValidationError'
  }
}

type Listener = () => void

const listeners = new Set<Listener>()
let revision = 0
let memoryTasks: TaskRecord[] | null = null
let memoryActivities: ActivityItem[] | null = null
let memoryRecurrenceState: RecurrenceStateMap | null = null
let idCounter = 0
let storageListenerAttached = false
let isReconciling = false

function notifyChange() {
  revision += 1
  for (const listener of listeners) {
    listener()
  }
}

function handleStorageEvent(event: StorageEvent) {
  if (
    event.key === null ||
    event.key === TASKS_STORAGE_KEY ||
    event.key === ACTIVITIES_STORAGE_KEY ||
    event.key === RECURRENCE_STATE_STORAGE_KEY
  ) {
    memoryTasks = null
    memoryActivities = null
    memoryRecurrenceState = null
    notifyChange()
  }
}

export function subscribeTaskChanges(listener: Listener): () => void {
  listeners.add(listener)

  if (typeof window !== 'undefined' && !storageListenerAttached) {
    window.addEventListener('storage', handleStorageEvent)
    storageListenerAttached = true
  }

  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined' && listeners.size === 0 && storageListenerAttached) {
      window.removeEventListener('storage', handleStorageEvent)
      storageListenerAttached = false
    }
  }
}

export function getTaskStoreRevision(): number {
  return revision
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  idCounter += 1
  return `${prefix}-${Date.now()}-${idCounter}`
}

function hasUniqueIds(items: ReadonlyArray<{ id: string }>): boolean {
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.id)) return false
    seen.add(item.id)
  }
  return true
}

function isValidTaskRecord(value: unknown): value is TaskRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  const hasValidDueDate =
    record.dueDate === undefined || record.dueDate === '' || isValidIsoDate(record.dueDate)
  const hasValidDueTime = record.dueTime === undefined || typeof record.dueTime === 'string'
  const hasValidDescription =
    record.description === undefined || typeof record.description === 'string'
  const hasValidTags =
    record.tags === undefined ||
    (Array.isArray(record.tags) &&
      record.tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0))
  const hasValidRecurrence =
    record.recurrenceFrequency === undefined ||
    (typeof record.recurrenceFrequency === 'string' &&
      VALID_RECURRENCE_FREQUENCIES.has(record.recurrenceFrequency))
  const hasValidOccurrenceDate =
    record.occurrenceDate === undefined || isValidIsoDate(record.occurrenceDate)
  const hasValidAnchorDate =
    record.recurrenceAnchorDate === undefined || isValidIsoDate(record.recurrenceAnchorDate)
  const hasValidMissed = record.isMissed === undefined || typeof record.isMissed === 'boolean'
  const hasValidEnabled =
    record.recurrenceEnabled === undefined || typeof record.recurrenceEnabled === 'boolean'

  return (
    typeof record.id === 'string' &&
    record.id.trim().length > 0 &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    typeof record.category === 'string' &&
    record.category.trim().length > 0 &&
    typeof record.priority === 'string' &&
    VALID_PRIORITIES.has(record.priority) &&
    hasValidDueDate &&
    hasValidDueTime &&
    hasValidDescription &&
    hasValidTags &&
    hasValidRecurrence &&
    hasValidOccurrenceDate &&
    hasValidAnchorDate &&
    hasValidMissed &&
    hasValidEnabled &&
    typeof record.isCompleted === 'boolean'
  )
}

function isValidActivityItem(value: unknown): value is ActivityItem {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.type === 'string' &&
    VALID_ACTIVITY_TYPES.has(record.type) &&
    typeof record.description === 'string' &&
    typeof record.timestamp === 'string'
  )
}

function saveTasks(tasks: TaskRecord[]): void {
  memoryTasks = tasks
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks))
  } catch {
    // Keep changes in memory when localStorage is unavailable or full.
  }
}

function saveActivities(activities: ActivityItem[]): void {
  memoryActivities = activities
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(activities))
  } catch {
    // Keep changes in memory when localStorage is unavailable or full.
  }
}

function loadRecurrenceState(): RecurrenceStateMap {
  if (typeof window === 'undefined') {
    return memoryRecurrenceState ? { ...memoryRecurrenceState } : {}
  }

  try {
    const raw = window.localStorage.getItem(RECURRENCE_STATE_STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        memoryRecurrenceState = parsed as RecurrenceStateMap
        return { ...memoryRecurrenceState }
      }
    }
  } catch {
    if (memoryRecurrenceState) return { ...memoryRecurrenceState }
  }
  return {}
}

function saveRecurrenceState(state: RecurrenceStateMap): void {
  memoryRecurrenceState = state
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RECURRENCE_STATE_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Keep changes in memory when localStorage is unavailable or full.
  }
}

function loadRawTasks(referenceDate: Date = new Date()): TaskRecord[] {
  if (typeof window === 'undefined') {
    return memoryTasks ? [...memoryTasks] : [...createMockTasks(referenceDate)]
  }

  let raw: string | null
  try {
    raw = window.localStorage.getItem(TASKS_STORAGE_KEY)
  } catch {
    if (memoryTasks) return [...memoryTasks]
    const seeded = [...createMockTasks(referenceDate)]
    memoryTasks = seeded
    return [...seeded]
  }

  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.every(isValidTaskRecord) && hasUniqueIds(parsed)) {
        const normalized = parsed.map((task) => ({
          ...task,
          dueDate: task.dueDate === '' ? undefined : task.dueDate,
          tags: normalizeTags(task.tags),
        }))
        memoryTasks = normalized
        return [...normalized]
      }
    } catch {
      // Malformed JSON falls through to self-heal storage with clean seed data.
    }
  }

  const seeded = [...createMockTasks(referenceDate)]
  saveTasks(seeded)
  return [...seeded]
}

function loadActivities(): ActivityItem[] {
  if (typeof window === 'undefined') {
    return memoryActivities ? [...memoryActivities] : [...MOCK_RECENT_ACTIVITY]
  }

  let raw: string | null
  try {
    raw = window.localStorage.getItem(ACTIVITIES_STORAGE_KEY)
  } catch {
    if (memoryActivities) return [...memoryActivities]
    const seeded = [...MOCK_RECENT_ACTIVITY]
    memoryActivities = seeded
    return [...seeded]
  }

  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.every(isValidActivityItem) && hasUniqueIds(parsed)) {
        memoryActivities = parsed
        return [...parsed]
      }
    } catch {
      // Malformed JSON falls through to self-heal storage with clean seed data.
    }
  }

  const seeded = [...MOCK_RECENT_ACTIVITY]
  saveActivities(seeded)
  return [...seeded]
}

function recordActivity(type: ActivityType, description: string, deterministicId?: string): void {
  const existing = loadActivities()
  const id = deterministicId ?? generateId('act')
  if (existing.some((item) => item.id === id)) return

  const entry: ActivityItem = {
    id,
    type,
    description,
    timestamp: 'Just now',
    createdAt: new Date().toISOString(),
  }
  saveActivities([entry, ...existing])
}

function applyReconciliation(
  sourceTasks: TaskRecord[],
  referenceDate: Date = new Date(),
  emitChange = false,
): TaskRecord[] {
  if (isReconciling) return sourceTasks
  isReconciling = true
  try {
    const stateMap = loadRecurrenceState()
    const result = reconcileRecurringTasks(sourceTasks, referenceDate, stateMap)
    if (result.changed) {
      saveTasks(result.tasks)
      for (const evt of result.missedEvents) {
        recordActivity(evt.type, evt.description, `act-missed-${evt.occurrenceId}`)
      }
      if (emitChange) notifyChange()
      return result.tasks
    }
    return sourceTasks
  } finally {
    isReconciling = false
  }
}

function loadTasks(referenceDate: Date = new Date(), reconcile = true): TaskRecord[] {
  const raw = loadRawTasks(referenceDate)
  if (!reconcile) return raw
  return applyReconciliation(raw, referenceDate, false)
}

function formatActivityRelativeTime(item: ActivityItem, now: Date): string {
  if (!item.createdAt) return item.timestamp
  const created = new Date(item.createdAt)
  if (Number.isNaN(created.getTime())) return item.timestamp
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 1000))
  if (diffSeconds < 60) return 'Just now'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes} ${diffMinutes === 1 ? 'min' : 'mins'} ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  return created.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatTimeDisplay(time24: string | undefined): string | undefined {
  if (!time24) return undefined
  const match = TIME_PATTERN.exec(time24.trim())
  if (!match) return time24
  const hour24 = Number(match[1])
  const minute = match[2]
  const period = hour24 >= 12 ? 'PM' : 'AM'
  const hour12 = hour24 % 12 || 12
  return `${hour12}:${minute} ${period}`
}

export function normalizeTimeInput(dueTime: string | undefined): string {
  if (!dueTime) return ''
  const trimmed = dueTime.trim()
  if (TIME_PATTERN.test(trimmed)) return trimmed
  const match12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed)
  if (!match12) return ''
  let hour = Number(match12[1])
  const minute = match12[2]
  const period = match12[3].toUpperCase()
  if (hour < 1 || hour > 12) return ''
  if (period === 'AM' && hour === 12) hour = 0
  if (period === 'PM' && hour !== 12) hour += 12
  return `${String(hour).padStart(2, '0')}:${minute}`
}

export function normalizeTags(tags?: readonly string[]): string[] | undefined {
  if (!tags || tags.length === 0) return undefined
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }
  return result.length > 0 ? result : undefined
}

function tagsEqual(a?: readonly string[], b?: readonly string[]): boolean {
  const listA = a ?? []
  const listB = b ?? []
  if (listA.length !== listB.length) return false
  for (let i = 0; i < listA.length; i += 1) {
    if (listA[i] !== listB[i]) return false
  }
  return true
}

export function getAvailableTags(tasks: readonly TaskRecord[] = getTasks()): string[] {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const task of tasks) {
    if (!task.tags) continue
    for (const tag of task.tags) {
      const key = tag.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      tags.push(tag)
    }
  }
  return tags
}

function validatePriority(priority: string): TaskPriority {
  if (!VALID_PRIORITIES.has(priority)) {
    throw new TaskValidationError('Please select a valid priority.')
  }
  return priority as TaskPriority
}

function validateFrequency(frequency: string | undefined): RecurrenceFrequency {
  if (!frequency) return 'none'
  if (!VALID_RECURRENCE_FREQUENCIES.has(frequency)) {
    throw new TaskValidationError('Please select a valid repeat frequency.')
  }
  return frequency as RecurrenceFrequency
}

function normalizeOptionalDate(dueDate: string | undefined): string | undefined {
  if (dueDate === undefined) return undefined
  const trimmed = dueDate.trim()
  if (!trimmed) return undefined
  if (!isValidIsoDate(trimmed)) {
    throw new TaskValidationError('Please enter a valid due date.')
  }
  return trimmed
}

function normalizeOptionalTime(dueTime: string | undefined): string | undefined {
  if (dueTime === undefined) return undefined
  const trimmed = dueTime.trim()
  if (!trimmed) return undefined
  if (TIME_PATTERN.test(trimmed)) return formatTimeDisplay(trimmed)
  return trimmed
}

export function getTasks(referenceDate: Date = new Date()): readonly TaskRecord[] {
  return loadTasks(referenceDate, true)
}

export function getTaskById(id: string): TaskRecord | undefined {
  return loadTasks().find((task) => task.id === id)
}

export function reconcileNow(referenceDate: Date = new Date()): readonly TaskRecord[] {
  const raw = loadRawTasks(referenceDate)
  return applyReconciliation(raw, referenceDate, true)
}

/**
 * Coordinates cross-tab reconciliation with the Web Locks API when available,
 * falling back seamlessly to idempotent deterministic reconciliation.
 */
export async function reconcileWithLock(referenceDate: Date = new Date()): Promise<void> {
  if (typeof navigator !== 'undefined' && 'locks' in navigator && navigator.locks?.request) {
    await navigator.locks.request('stikin-tasks-reconcile', async () => {
      reconcileNow(referenceDate)
    })
    return
  }
  reconcileNow(referenceDate)
}

export function createTask(input: CreateTaskInput, referenceDate: Date = new Date()): TaskRecord {
  const title = input.title.trim()
  if (!title) {
    throw new TaskValidationError('Task title is required.')
  }

  const category = input.category.trim()
  if (!category) {
    throw new TaskValidationError('Please select a category.')
  }

  const priority = validatePriority(input.priority)
  const recurrenceFrequency = validateFrequency(input.recurrenceFrequency)
  const isRec = recurrenceFrequency !== 'none'
  const rawDueDate = normalizeOptionalDate(input.dueDate)
  const dueDate = isRec ? (rawDueDate ?? toLocalIsoDate(referenceDate)) : rawDueDate
  const dueTime = normalizeOptionalTime(input.dueTime)
  const description = input.description?.trim() || undefined
  const tags = normalizeTags(input.tags)
  const nowIso = referenceDate.toISOString()

  const seriesId = isRec ? generateId('series') : undefined
  const taskId =
    seriesId && dueDate ? getDeterministicOccurrenceId(seriesId, dueDate) : generateId('task')

  const newTask: TaskRecord = {
    id: taskId,
    title,
    description,
    category,
    priority,
    tags,
    dueDate,
    dueTime,
    isCompleted: false,
    isTodayFocus: Boolean(input.isTodayFocus),
    recurrenceFrequency: isRec ? recurrenceFrequency : undefined,
    recurrenceSeriesId: seriesId,
    recurrenceAnchorDate: isRec ? dueDate : undefined,
    occurrenceDate: isRec ? dueDate : undefined,
    recurrenceEnabled: isRec ? true : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  const current = loadRawTasks(referenceDate)
  saveTasks([newTask, ...current])
  recordActivity('task_created', `Created task "${newTask.title}"`)
  notifyChange()
  return newTask
}

export function updateTask(
  id: string,
  input: UpdateTaskInput,
  scope: EditScope = 'occurrence',
  referenceDate: Date = new Date(),
): TaskRecord {
  const current = loadRawTasks(referenceDate)
  const index = current.findIndex((task) => task.id === id)
  if (index === -1) {
    throw new TaskValidationError('Task not found.')
  }

  const existing = current[index]
  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title
  if (!nextTitle) {
    throw new TaskValidationError('Task title is required.')
  }

  const nextCategory = input.category !== undefined ? input.category.trim() : existing.category
  if (!nextCategory) {
    throw new TaskValidationError('Please select a category.')
  }

  const nextPriority =
    input.priority !== undefined ? validatePriority(input.priority) : existing.priority
  const nextTags = input.tags !== undefined ? normalizeTags(input.tags) : existing.tags
  const nextDescription =
    input.description !== undefined ? input.description.trim() || undefined : existing.description
  const nextDueDate =
    input.dueDate !== undefined ? normalizeOptionalDate(input.dueDate) : existing.dueDate
  const nextDueTime =
    input.dueTime !== undefined ? normalizeOptionalTime(input.dueTime) : existing.dueTime
  const nextIsTodayFocus =
    input.isTodayFocus !== undefined ? Boolean(input.isTodayFocus) : existing.isTodayFocus
  const nextIsCompleted =
    input.isCompleted !== undefined ? Boolean(input.isCompleted) : existing.isCompleted

  const requestedFreq =
    input.recurrenceFrequency !== undefined
      ? validateFrequency(input.recurrenceFrequency)
      : (existing.recurrenceFrequency ?? 'none')

  const turningRecurringOn = requestedFreq !== 'none' && !existing.recurrenceSeriesId
  const turningRecurringOff = requestedFreq === 'none' && Boolean(existing.recurrenceSeriesId)
  const nextFreq: RecurrenceFrequency | undefined =
    requestedFreq === 'none' ? undefined : requestedFreq

  const didChange =
    nextTitle !== existing.title ||
    nextDescription !== existing.description ||
    nextCategory !== existing.category ||
    nextPriority !== existing.priority ||
    !tagsEqual(nextTags, existing.tags) ||
    nextDueDate !== existing.dueDate ||
    nextDueTime !== existing.dueTime ||
    nextIsTodayFocus !== existing.isTodayFocus ||
    nextIsCompleted !== existing.isCompleted ||
    requestedFreq !== (existing.recurrenceFrequency ?? 'none')

  if (!didChange) {
    return existing
  }

  const nowIso = referenceDate.toISOString()
  let nextCompletedAt = existing.completedAt
  if (nextIsCompleted && !existing.isCompleted) {
    nextCompletedAt = nowIso
  } else if (!nextIsCompleted && existing.isCompleted) {
    nextCompletedAt = undefined
  }

  const seriesId = turningRecurringOn
    ? generateId('series')
    : turningRecurringOff
      ? existing.recurrenceSeriesId
      : existing.recurrenceSeriesId
  const resolvedDueDate = nextFreq && !nextDueDate ? toLocalIsoDate(referenceDate) : nextDueDate

  const updated: TaskRecord = {
    ...existing,
    title: nextTitle,
    description: nextDescription,
    category: nextCategory,
    priority: nextPriority,
    tags: nextTags,
    dueDate: resolvedDueDate,
    dueTime: nextDueTime,
    isTodayFocus: nextIsTodayFocus,
    isCompleted: nextIsCompleted,
    completedAt: nextCompletedAt,
    recurrenceFrequency: turningRecurringOff ? existing.recurrenceFrequency : nextFreq,
    recurrenceSeriesId: seriesId,
    recurrenceAnchorDate: turningRecurringOn
      ? resolvedDueDate
      : scope === 'series' && resolvedDueDate && resolvedDueDate !== existing.dueDate
        ? resolvedDueDate
        : existing.recurrenceAnchorDate,
    occurrenceDate: turningRecurringOn ? resolvedDueDate : existing.occurrenceDate,
    recurrenceEnabled: turningRecurringOff
      ? false
      : turningRecurringOn
        ? true
        : existing.recurrenceEnabled,
    updatedAt: nowIso,
  }

  const nextList = [...current]
  nextList[index] = updated

  if (existing.recurrenceSeriesId && turningRecurringOff) {
    const stateMap = loadRecurrenceState()
    stateMap[existing.recurrenceSeriesId] = {
      ...stateMap[existing.recurrenceSeriesId],
      disabled: true,
    }
    saveRecurrenceState(stateMap)
    for (let i = 0; i < nextList.length; i += 1) {
      const t = nextList[i]
      if (t.recurrenceSeriesId === existing.recurrenceSeriesId && !t.isCompleted && !t.isMissed) {
        nextList[i] = { ...t, recurrenceEnabled: false, updatedAt: nowIso }
      }
    }
  } else if (scope === 'series' && existing.recurrenceSeriesId) {
    // Propagate edits only to active (non-completed, non-missed) occurrences; never rewrite history.
    for (let i = 0; i < nextList.length; i += 1) {
      const t = nextList[i]
      if (
        t.id !== updated.id &&
        t.recurrenceSeriesId === existing.recurrenceSeriesId &&
        !t.isCompleted &&
        !t.isMissed
      ) {
        nextList[i] = {
          ...t,
          title: updated.title,
          description: updated.description,
          category: updated.category,
          priority: updated.priority,
          tags: updated.tags ? [...updated.tags] : undefined,
          dueTime: updated.dueTime,
          isTodayFocus: updated.isTodayFocus,
          recurrenceFrequency: updated.recurrenceFrequency,
          recurrenceAnchorDate: updated.recurrenceAnchorDate,
          updatedAt: nowIso,
        }
      }
    }
  }

  const onlyCompletionChanged =
    nextTitle === existing.title &&
    nextDescription === existing.description &&
    nextCategory === existing.category &&
    nextPriority === existing.priority &&
    tagsEqual(nextTags, existing.tags) &&
    nextDueDate === existing.dueDate &&
    nextDueTime === existing.dueTime &&
    nextIsTodayFocus === existing.isTodayFocus &&
    requestedFreq === (existing.recurrenceFrequency ?? 'none') &&
    nextIsCompleted !== existing.isCompleted

  saveTasks(nextList)
  if (nextIsCompleted && !existing.isCompleted) {
    recordActivity('task_completed', `Completed "${updated.title}"`)
    applyReconciliation(nextList, referenceDate, false)
  } else if (onlyCompletionChanged) {
    recordActivity('task_updated', `Reopened task "${updated.title}"`)
  } else {
    recordActivity('task_updated', `Updated task "${updated.title}"`)
  }
  notifyChange()
  return updated
}

export function toggleTaskCompletion(id: string, referenceDate: Date = new Date()): TaskRecord {
  const current = loadRawTasks(referenceDate)
  const target = current.find((task) => task.id === id)
  if (!target) {
    throw new TaskValidationError('Task not found.')
  }
  if (target.isMissed) {
    throw new TaskValidationError(
      'Missed occurrences are preserved in history and cannot be reopened.',
    )
  }
  return updateTask(id, { isCompleted: !target.isCompleted }, 'occurrence', referenceDate)
}

export function deleteTask(
  id: string,
  mode: 'occurrence' | 'series' = 'occurrence',
  referenceDate: Date = new Date(),
): boolean {
  const current = loadRawTasks(referenceDate)
  const target = current.find((task) => task.id === id)
  if (!target) return false

  if (mode === 'series' && target.recurrenceSeriesId) {
    const nowIso = referenceDate.toISOString()
    const stateMap = loadRecurrenceState()
    stateMap[target.recurrenceSeriesId] = {
      ...stateMap[target.recurrenceSeriesId],
      disabled: true,
    }
    saveRecurrenceState(stateMap)

    // Disable future recurrence while preserving all completed and missed historical records.
    const nextList = current.map((task) =>
      task.recurrenceSeriesId === target.recurrenceSeriesId && !task.isCompleted && !task.isMissed
        ? { ...task, recurrenceEnabled: false, updatedAt: nowIso }
        : task,
    )
    saveTasks(nextList)
    recordActivity(
      'series_stopped',
      `Stopped recurring series "${target.title}" (history preserved)`,
    )
    notifyChange()
    return true
  }

  // Record skipped occurrence date so deleting an active occurrence doesn't immediately resurrect it.
  if (target.recurrenceSeriesId && target.occurrenceDate) {
    const stateMap = loadRecurrenceState()
    const prev = stateMap[target.recurrenceSeriesId] ?? {}
    const skipped = new Set(prev.skippedDates ?? [])
    skipped.add(target.occurrenceDate)
    stateMap[target.recurrenceSeriesId] = { ...prev, skippedDates: [...skipped] }
    saveRecurrenceState(stateMap)
  }

  const nextList = current.filter((task) => task.id !== id)
  saveTasks(nextList)
  recordActivity('task_deleted', `Deleted task "${target.title}"`)
  notifyChange()
  return true
}

export function getRecentActivity(limit?: number): readonly ActivityItem[] {
  const now = new Date()
  const hydrated = loadActivities().map((item) => ({
    ...item,
    timestamp: formatActivityRelativeTime(item, now),
  }))
  if (typeof limit === 'number' && limit >= 0) {
    return hydrated.slice(0, limit)
  }
  return hydrated
}

export const taskService = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  toggleTaskCompletion,
  deleteTask,
  reconcileNow,
  reconcileWithLock,
  getRecentActivity,
  subscribeTaskChanges,
  getTaskStoreRevision,
} as const
