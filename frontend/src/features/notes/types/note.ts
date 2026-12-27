export const DEFAULT_NOTE_GROUP_ID = 'general'
export const DEFAULT_NOTE_GROUP_NAME = 'General'

export interface NoteGroup {
  id: string
  name: string
  isDefault?: boolean
  createdAt: string
}

export type NoteColorId = 'default' | 'sage' | 'amber' | 'sky' | 'rose' | 'lavender'

export interface StickyNoteLayout {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Canonical reminder metadata embedded directly on StickyNoteRecord inside
 * the versioned `stikin-notes-v1` store. Ready for Spring Boot REST & MongoDB.
 */
export interface NoteReminder {
  /** Absolute scheduled instant as ISO-8601 UTC string. */
  scheduledAt: string
  /** Local calendar date 'YYYY-MM-DD' preserved for DST-safe display. */
  localDate: string
  /** Local 24-hour time 'HH:mm' preserved for DST-safe display. */
  localTime: string
  /** Unique ID per scheduled revision; regenerated on edit to avoid duplicates & allow re-alerting. */
  scheduleId: string
  /** ISO timestamp when an alert was dispatched for this scheduleId (prevents duplicate alerts). */
  notifiedAt?: string
  /** ISO timestamp when user explicitly acknowledged/dismissed this scheduleId. */
  dismissedAt?: string
}

export interface StickyNoteRecord {
  id: string
  title: string
  content: string
  groupId?: string
  color?: NoteColorId
  pinned?: boolean
  layout?: StickyNoteLayout
  reminder?: NoteReminder
  createdAt: string
  updatedAt: string
}

export interface NoteStoreSnapshot {
  schemaVersion: 2
  notes: StickyNoteRecord[]
  groups: NoteGroup[]
}

export interface CreateNoteInput {
  title: string
  content: string
  groupId?: string
  color?: NoteColorId
  pinned?: boolean
  layout?: StickyNoteLayout
  reminder?: NoteReminder
}

export interface UpdateNoteInput {
  title?: string
  content?: string
  groupId?: string
  color?: NoteColorId
  pinned?: boolean
  layout?: StickyNoteLayout | null
  reminder?: NoteReminder | null
}

/**
 * Storage contract decoupling Sticky Notes UI from local persistence.
 * Replace `localNoteStorageAdapter` with a Spring Boot REST API adapter,
 * MongoDB cloud persistence, or Electron SQLite offline storage in future sprints.
 */
export interface NoteStorageAdapter {
  readonly name: string
  getSnapshot: () => NoteStoreSnapshot
  getNotes: () => readonly StickyNoteRecord[]
  getNoteById: (id: string) => StickyNoteRecord | undefined
  getGroups: () => readonly NoteGroup[]
  createNote: (input: CreateNoteInput, referenceDate?: Date) => StickyNoteRecord
  updateNote: (id: string, input: UpdateNoteInput, referenceDate?: Date) => StickyNoteRecord
  updateNoteLayout: (id: string, layout: StickyNoteLayout | null) => StickyNoteRecord | undefined
  resetAllLayouts: () => void
  togglePinNote: (id: string) => StickyNoteRecord | undefined
  setNoteColor: (id: string, color: NoteColorId) => StickyNoteRecord | undefined
  moveNoteToGroup: (id: string, groupId: string) => StickyNoteRecord | undefined
  setNoteReminder: (id: string, reminder: NoteReminder) => StickyNoteRecord | undefined
  clearNoteReminder: (id: string) => StickyNoteRecord | undefined
  markReminderNotified: (id: string, scheduleId: string, notifiedAtIso: string) => boolean
  dismissReminder: (id: string, scheduleId: string, dismissedAtIso: string) => boolean
  createGroup: (name: string, referenceDate?: Date) => NoteGroup
  renameGroup: (id: string, name: string) => NoteGroup
  deleteGroup: (id: string) => { deleted: boolean; reassignedCount: number }
  deleteNote: (id: string) => boolean
  subscribe: (listener: () => void) => () => void
  getRevision: () => number
}
