import { isNoteColorId } from '@/features/notes/data/noteColors'
import { createMockNoteGroups, createMockNotes } from '@/features/notes/data/notesMockData'
import {
  DEFAULT_NOTE_GROUP_ID,
  type CreateNoteInput,
  type NoteColorId,
  type NoteGroup,
  type NoteReminder,
  type NoteStorageAdapter,
  type NoteStoreSnapshot,
  type StickyNoteLayout,
  type StickyNoteRecord,
  type UpdateNoteInput,
} from '@/features/notes/types/note'
import {
  createDefaultNoteGroup,
  ensureDefaultGroup,
  resolveNoteGroupId,
} from '@/features/notes/utils/noteGroups'
import { isValidNoteLayout } from '@/features/notes/utils/noteLayout'
import { sanitizeNoteReminder } from '@/features/notes/utils/noteReminders'

const NOTES_STORAGE_KEY = 'stikin-notes-v1'
const CURRENT_SCHEMA_VERSION = 2
const MAX_GROUP_NAME_LENGTH = 40

export class NoteValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NoteValidationError'
  }
}

type Listener = () => void

const listeners = new Set<Listener>()
let revision = 0
let memorySnapshot: NoteStoreSnapshot | null = null
let idCounter = 0
let storageListenerAttached = false

function notifyChange() {
  revision += 1
  for (const listener of listeners) {
    listener()
  }
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key === null || event.key === NOTES_STORAGE_KEY) {
    memorySnapshot = null
    notifyChange()
  }
}

export function subscribeNoteChanges(listener: Listener): () => void {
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

export function getNoteStoreRevision(): number {
  return revision
}

function generateId(prefix: 'note' | 'grp'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  idCounter += 1
  return `${prefix}-${Date.now()}-${idCounter}`
}

function sanitizeTimestamp(value: unknown, fallbackIso: string): string {
  if (typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value))) {
    return value
  }
  return fallbackIso
}

function sanitizeNoteRecord(
  value: unknown,
  validGroupIds: ReadonlySet<string>,
  fallbackIso: string,
): StickyNoteRecord | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>

  if (typeof record.id !== 'string' || record.id.trim().length === 0) return null
  if (typeof record.title !== 'string' && typeof record.content !== 'string') return null

  const title = typeof record.title === 'string' ? record.title : ''
  const content = typeof record.content === 'string' ? record.content : ''
  const createdAt = sanitizeTimestamp(record.createdAt, fallbackIso)
  const updatedAt = sanitizeTimestamp(record.updatedAt, createdAt)

  const sanitized: StickyNoteRecord = {
    id: record.id.trim(),
    title,
    content,
    groupId:
      typeof record.groupId === 'string' && validGroupIds.has(record.groupId)
        ? record.groupId
        : DEFAULT_NOTE_GROUP_ID,
    createdAt,
    updatedAt,
  }

  if (isNoteColorId(record.color)) {
    sanitized.color = record.color
  }
  if (typeof record.pinned === 'boolean') {
    sanitized.pinned = record.pinned
  }
  if (isValidNoteLayout(record.layout)) {
    sanitized.layout = {
      x: record.layout.x,
      y: record.layout.y,
      width: record.layout.width,
      height: record.layout.height,
    }
  }
  const cleanReminder = sanitizeNoteReminder(record.reminder)
  if (cleanReminder) {
    sanitized.reminder = cleanReminder
  }

  return sanitized
}

function deduplicateAndSanitizeNotes(
  rawNotes: readonly unknown[],
  validGroupIds: ReadonlySet<string>,
  fallbackIso: string,
): { notes: StickyNoteRecord[]; repaired: boolean } {
  const seen = new Set<string>()
  const notes: StickyNoteRecord[] = []
  let repaired = false

  for (const item of rawNotes) {
    const clean = sanitizeNoteRecord(item, validGroupIds, fallbackIso)
    if (!clean) {
      repaired = true
      continue
    }
    if (seen.has(clean.id)) {
      repaired = true
      continue
    }
    seen.add(clean.id)
    notes.push(clean)
  }

  return { notes, repaired }
}

function sanitizeGroups(rawGroups: readonly unknown[], referenceDate: Date): NoteGroup[] {
  const candidates: NoteGroup[] = []
  const fallbackIso = referenceDate.toISOString()

  for (const item of rawGroups) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue
    if (typeof rec.name !== 'string' || !rec.name.trim()) continue
    candidates.push({
      id: rec.id.trim(),
      name: rec.name.trim(),
      isDefault: rec.id.trim() === DEFAULT_NOTE_GROUP_ID ? true : undefined,
      createdAt: sanitizeTimestamp(rec.createdAt, fallbackIso),
    })
  }

  return ensureDefaultGroup(candidates, referenceDate)
}

function cloneSnapshot(snapshot: NoteStoreSnapshot): NoteStoreSnapshot {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    notes: snapshot.notes.map((n) => ({
      ...n,
      ...(n.layout ? { layout: { ...n.layout } } : {}),
      ...(n.reminder ? { reminder: { ...n.reminder } } : {}),
    })),
    groups: snapshot.groups.map((g) => ({ ...g })),
  }
}

function createSeededSnapshot(referenceDate: Date): NoteStoreSnapshot {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    notes: [...createMockNotes(referenceDate)],
    groups: [...createMockNoteGroups(referenceDate)],
  }
}

function saveSnapshot(snapshot: NoteStoreSnapshot): void {
  const normalized: NoteStoreSnapshot = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    notes: snapshot.notes,
    groups: ensureDefaultGroup(snapshot.groups),
  }
  memorySnapshot = normalized
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(normalized))
  } catch {
    // Retain changes in memory if localStorage is unavailable or quota-exceeded.
  }
}

function loadSnapshot(referenceDate: Date = new Date()): NoteStoreSnapshot {
  const fallbackIso = referenceDate.toISOString()

  if (typeof window === 'undefined') {
    if (memorySnapshot) return cloneSnapshot(memorySnapshot)
    const seeded = createSeededSnapshot(referenceDate)
    memorySnapshot = seeded
    return cloneSnapshot(seeded)
  }

  let raw: string | null
  try {
    raw = window.localStorage.getItem(NOTES_STORAGE_KEY)
  } catch {
    if (memorySnapshot) return cloneSnapshot(memorySnapshot)
    const seeded = createSeededSnapshot(referenceDate)
    memorySnapshot = seeded
    return cloneSnapshot(seeded)
  }

  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)

      // Backward-compatible migration: Day 11/12 stored a bare StickyNoteRecord[] array.
      if (Array.isArray(parsed)) {
        const groups = [createDefaultNoteGroup(referenceDate)]
        const validGroupIds = new Set(groups.map((g) => g.id))
        const { notes } = deduplicateAndSanitizeNotes(parsed, validGroupIds, fallbackIso)
        const migrated: NoteStoreSnapshot = {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          notes,
          groups,
        }
        saveSnapshot(migrated)
        return cloneSnapshot(migrated)
      }

      // Current v2 envelope: { schemaVersion: 2, notes: [], groups: [] }
      if (parsed && typeof parsed === 'object') {
        const envelope = parsed as Record<string, unknown>
        if (Array.isArray(envelope.notes)) {
          const rawGroups = Array.isArray(envelope.groups) ? envelope.groups : []
          const groups = sanitizeGroups(rawGroups, referenceDate)
          const validGroupIds = new Set(groups.map((g) => g.id))
          const { notes, repaired } = deduplicateAndSanitizeNotes(
            envelope.notes,
            validGroupIds,
            fallbackIso,
          )
          const normalized: NoteStoreSnapshot = {
            schemaVersion: CURRENT_SCHEMA_VERSION,
            notes,
            groups,
          }
          memorySnapshot = normalized

          // Self-heal persisted envelope if version differed or malformed items were dropped.
          if (envelope.schemaVersion !== CURRENT_SCHEMA_VERSION || repaired) {
            saveSnapshot(normalized)
          }

          return cloneSnapshot(normalized)
        }
      }
    } catch {
      // Unparseable JSON falls through to seed recovery.
    }
  }

  const seeded = createSeededSnapshot(referenceDate)
  saveSnapshot(seeded)
  return cloneSnapshot(seeded)
}

export function getSnapshot(referenceDate: Date = new Date()): NoteStoreSnapshot {
  return loadSnapshot(referenceDate)
}

export function getNotes(referenceDate: Date = new Date()): readonly StickyNoteRecord[] {
  return loadSnapshot(referenceDate).notes
}

export function getGroups(referenceDate: Date = new Date()): readonly NoteGroup[] {
  return loadSnapshot(referenceDate).groups
}

export function getNoteById(id: string): StickyNoteRecord | undefined {
  return loadSnapshot().notes.find((note) => note.id === id)
}

export function createNote(
  input: CreateNoteInput,
  referenceDate: Date = new Date(),
): StickyNoteRecord {
  const title = input.title.trim()
  const content = input.content.trim()

  if (!title && !content) {
    throw new NoteValidationError('Please enter a note title or content.')
  }

  const snapshot = loadSnapshot(referenceDate)
  const validGroupIds = new Set(snapshot.groups.map((g) => g.id))
  const groupId = resolveNoteGroupId({ groupId: input.groupId }, validGroupIds)

  const nowIso = referenceDate.toISOString()
  const cleanReminder = sanitizeNoteReminder(input.reminder)
  const newNote: StickyNoteRecord = {
    id: generateId('note'),
    title,
    content,
    groupId,
    ...(input.color && isNoteColorId(input.color) ? { color: input.color } : {}),
    ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
    ...(input.layout && isValidNoteLayout(input.layout) ? { layout: input.layout } : {}),
    ...(cleanReminder ? { reminder: cleanReminder } : {}),
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  saveSnapshot({ ...snapshot, notes: [newNote, ...snapshot.notes] })
  notifyChange()
  return newNote
}

export function updateNote(
  id: string,
  input: UpdateNoteInput,
  referenceDate: Date = new Date(),
): StickyNoteRecord {
  const snapshot = loadSnapshot(referenceDate)
  const index = snapshot.notes.findIndex((note) => note.id === id)
  if (index === -1) {
    throw new NoteValidationError('Note not found.')
  }

  const validGroupIds = new Set(snapshot.groups.map((g) => g.id))
  const existing = snapshot.notes[index]
  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title
  const nextContent = input.content !== undefined ? input.content.trim() : existing.content

  if (!nextTitle && !nextContent) {
    throw new NoteValidationError('Please enter a note title or content.')
  }

  const nextColor = input.color !== undefined ? input.color : existing.color
  const nextPinned = input.pinned !== undefined ? input.pinned : existing.pinned
  const nextGroupId =
    input.groupId !== undefined
      ? resolveNoteGroupId({ groupId: input.groupId }, validGroupIds)
      : resolveNoteGroupId(existing, validGroupIds)
  const nextLayout =
    input.layout === null
      ? undefined
      : input.layout !== undefined && isValidNoteLayout(input.layout)
        ? input.layout
        : existing.layout
  const nextReminder =
    input.reminder === null
      ? undefined
      : input.reminder !== undefined
        ? sanitizeNoteReminder(input.reminder)
        : existing.reminder

  const contentChanged = nextTitle !== existing.title || nextContent !== existing.content
  const colorChanged = nextColor !== existing.color
  const pinnedChanged = Boolean(nextPinned) !== Boolean(existing.pinned)
  const groupChanged = nextGroupId !== resolveNoteGroupId(existing, validGroupIds)
  const layoutChanged =
    nextLayout?.x !== existing.layout?.x ||
    nextLayout?.y !== existing.layout?.y ||
    nextLayout?.width !== existing.layout?.width ||
    nextLayout?.height !== existing.layout?.height
  const reminderChanged =
    nextReminder?.scheduledAt !== existing.reminder?.scheduledAt ||
    nextReminder?.scheduleId !== existing.reminder?.scheduleId ||
    nextReminder?.notifiedAt !== existing.reminder?.notifiedAt ||
    nextReminder?.dismissedAt !== existing.reminder?.dismissedAt

  if (
    !contentChanged &&
    !colorChanged &&
    !pinnedChanged &&
    !groupChanged &&
    !layoutChanged &&
    !reminderChanged
  ) {
    return existing
  }

  const updated: StickyNoteRecord = {
    ...existing,
    title: nextTitle,
    content: nextContent,
    groupId: nextGroupId,
    ...(nextColor ? { color: nextColor } : {}),
    ...(nextPinned !== undefined ? { pinned: nextPinned } : {}),
    ...(nextLayout ? { layout: nextLayout } : {}),
    ...(nextReminder ? { reminder: nextReminder } : {}),
    // Preserve last-edited content timestamp on pure metadata/layout/reminder updates.
    updatedAt: contentChanged ? referenceDate.toISOString() : existing.updatedAt,
  }

  if (!nextLayout) delete updated.layout
  if (!nextColor) delete updated.color
  if (!nextReminder) delete updated.reminder

  const nextNotes = [...snapshot.notes]
  nextNotes[index] = updated
  saveSnapshot({ ...snapshot, notes: nextNotes })
  notifyChange()
  return updated
}

export function updateNoteLayout(
  id: string,
  layout: StickyNoteLayout | null,
): StickyNoteRecord | undefined {
  const snapshot = loadSnapshot()
  if (!snapshot.notes.some((note) => note.id === id)) return undefined
  return updateNote(id, { layout })
}

export function resetAllLayouts(): void {
  const snapshot = loadSnapshot()
  let changed = false
  const nextNotes = snapshot.notes.map((note) => {
    if (!note.layout) return note
    changed = true
    const clone: StickyNoteRecord = { ...note }
    delete clone.layout
    return clone
  })
  if (!changed) return
  saveSnapshot({ ...snapshot, notes: nextNotes })
  notifyChange()
}

export function togglePinNote(id: string): StickyNoteRecord | undefined {
  const existing = getNoteById(id)
  if (!existing) return undefined
  return updateNote(id, { pinned: !existing.pinned })
}

export function setNoteColor(id: string, color: NoteColorId): StickyNoteRecord | undefined {
  if (!isNoteColorId(color)) return undefined
  const existing = getNoteById(id)
  if (!existing) return undefined
  return updateNote(id, { color })
}

export function moveNoteToGroup(id: string, groupId: string): StickyNoteRecord | undefined {
  const snapshot = loadSnapshot()
  if (!snapshot.notes.some((note) => note.id === id)) return undefined
  const validGroupIds = new Set(snapshot.groups.map((g) => g.id))
  const resolved = resolveNoteGroupId({ groupId }, validGroupIds)
  return updateNote(id, { groupId: resolved })
}

export function setNoteReminder(id: string, reminder: NoteReminder): StickyNoteRecord | undefined {
  const clean = sanitizeNoteReminder(reminder)
  if (!clean) return undefined
  const existing = getNoteById(id)
  if (!existing) return undefined
  return updateNote(id, { reminder: clean })
}

export function clearNoteReminder(id: string): StickyNoteRecord | undefined {
  const existing = getNoteById(id)
  if (!existing) return undefined
  return updateNote(id, { reminder: null })
}

/**
 * Marks a reminder schedule as notified (idempotent — returns false if already notified/dismissed/replaced).
 */
export function markReminderNotified(
  id: string,
  scheduleId: string,
  notifiedAtIso: string,
): boolean {
  const existing = getNoteById(id)
  if (!existing?.reminder) return false
  if (existing.reminder.scheduleId !== scheduleId) return false
  if (existing.reminder.notifiedAt || existing.reminder.dismissedAt) return false
  updateNote(id, {
    reminder: {
      ...existing.reminder,
      notifiedAt: notifiedAtIso,
    },
  })
  return true
}

/**
 * Acknowledges/dismisses a reminder schedule so it never fires repeatedly.
 */
export function dismissReminder(id: string, scheduleId: string, dismissedAtIso: string): boolean {
  const existing = getNoteById(id)
  if (!existing?.reminder) return false
  if (existing.reminder.scheduleId !== scheduleId) return false
  if (existing.reminder.dismissedAt) return false
  updateNote(id, {
    reminder: {
      ...existing.reminder,
      notifiedAt: existing.reminder.notifiedAt ?? dismissedAtIso,
      dismissedAt: dismissedAtIso,
    },
  })
  return true
}

function validateGroupName(name: string, groups: readonly NoteGroup[], excludeId?: string): string {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new NoteValidationError('Please enter a group name.')
  }
  if (trimmed.length > MAX_GROUP_NAME_LENGTH) {
    throw new NoteValidationError(`Group name must be ${MAX_GROUP_NAME_LENGTH} characters or less.`)
  }
  const normalized = trimmed.toLowerCase()
  const duplicate = groups.some(
    (group) => group.id !== excludeId && group.name.trim().toLowerCase() === normalized,
  )
  if (duplicate) {
    throw new NoteValidationError(`A group named "${trimmed}" already exists.`)
  }
  return trimmed
}

export function createGroup(name: string, referenceDate: Date = new Date()): NoteGroup {
  const snapshot = loadSnapshot(referenceDate)
  const cleanName = validateGroupName(name, snapshot.groups)
  const newGroup: NoteGroup = {
    id: generateId('grp'),
    name: cleanName,
    createdAt: referenceDate.toISOString(),
  }
  saveSnapshot({ ...snapshot, groups: [...snapshot.groups, newGroup] })
  notifyChange()
  return newGroup
}

export function renameGroup(id: string, name: string): NoteGroup {
  if (id === DEFAULT_NOTE_GROUP_ID) {
    throw new NoteValidationError('The default General group cannot be renamed.')
  }
  const snapshot = loadSnapshot()
  const index = snapshot.groups.findIndex((g) => g.id === id)
  if (index === -1) {
    throw new NoteValidationError('Group not found.')
  }
  const cleanName = validateGroupName(name, snapshot.groups, id)
  const existing = snapshot.groups[index]
  if (existing.name === cleanName) return existing

  const updated: NoteGroup = { ...existing, name: cleanName }
  const nextGroups = [...snapshot.groups]
  nextGroups[index] = updated
  saveSnapshot({ ...snapshot, groups: nextGroups })
  notifyChange()
  return updated
}

/**
 * Deletes a custom group and safely moves all of its notes back to General.
 * Never deletes any sticky notes.
 */
export function deleteGroup(id: string): { deleted: boolean; reassignedCount: number } {
  if (id === DEFAULT_NOTE_GROUP_ID) {
    return { deleted: false, reassignedCount: 0 }
  }
  const snapshot = loadSnapshot()
  if (!snapshot.groups.some((g) => g.id === id)) {
    return { deleted: false, reassignedCount: 0 }
  }

  let reassignedCount = 0
  const nextNotes = snapshot.notes.map((note) => {
    if (note.groupId === id) {
      reassignedCount += 1
      return { ...note, groupId: DEFAULT_NOTE_GROUP_ID }
    }
    return note
  })
  const nextGroups = snapshot.groups.filter((g) => g.id !== id)

  saveSnapshot({ ...snapshot, notes: nextNotes, groups: nextGroups })
  notifyChange()
  return { deleted: true, reassignedCount }
}

export function deleteNote(id: string): boolean {
  const snapshot = loadSnapshot()
  const nextNotes = snapshot.notes.filter((note) => note.id !== id)
  if (nextNotes.length === snapshot.notes.length) return false
  saveSnapshot({ ...snapshot, notes: nextNotes })
  notifyChange()
  return true
}

export const localNoteStorageAdapter: NoteStorageAdapter = {
  name: 'local-storage',
  getSnapshot,
  getNotes,
  getNoteById,
  getGroups,
  createNote,
  updateNote,
  updateNoteLayout,
  resetAllLayouts,
  togglePinNote,
  setNoteColor,
  moveNoteToGroup,
  setNoteReminder,
  clearNoteReminder,
  markReminderNotified,
  dismissReminder,
  createGroup,
  renameGroup,
  deleteGroup,
  deleteNote,
  subscribe: subscribeNoteChanges,
  getRevision: getNoteStoreRevision,
}

export const noteService: NoteStorageAdapter = localNoteStorageAdapter
