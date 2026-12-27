import {
  createBlock,
  ensureNonEmptyBlocks,
  type NoteEditorBlock,
} from '@/features/notes/utils/noteBlocks'

const MY_NOTES_STORAGE_KEY = 'stikin-my-notes-v1'

export interface MyNotesDocument {
  blocks: NoteEditorBlock[]
  updatedAt: string
}

type Listener = () => void

const listeners = new Set<Listener>()
let revision = 0
let memoryDoc: MyNotesDocument | null = null
let storageListenerAttached = false

function notifyChange() {
  revision += 1
  for (const listener of listeners) {
    listener()
  }
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key === null || event.key === MY_NOTES_STORAGE_KEY) {
    memoryDoc = null
    notifyChange()
  }
}

export function subscribeMyNotesChanges(listener: Listener): () => void {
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

export function getMyNotesRevision(): number {
  return revision
}

function isValidBlock(value: unknown): value is NoteEditorBlock {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    record.id.trim().length > 0 &&
    (record.type === 'paragraph' || record.type === 'numbered') &&
    typeof record.text === 'string'
  )
}

function createEmptyDocument(): MyNotesDocument {
  return {
    blocks: [createBlock('paragraph', '')],
    updatedAt: '',
  }
}

function saveToStorage(doc: MyNotesDocument): void {
  memoryDoc = doc
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(MY_NOTES_STORAGE_KEY, JSON.stringify(doc))
  } catch {
    // Keep edits safely in memory if localStorage is unavailable or quota-exceeded.
  }
}

export function loadMyNotes(): MyNotesDocument {
  if (typeof window === 'undefined') {
    return memoryDoc
      ? { blocks: ensureNonEmptyBlocks(memoryDoc.blocks), updatedAt: memoryDoc.updatedAt }
      : createEmptyDocument()
  }

  let raw: string | null
  try {
    raw = window.localStorage.getItem(MY_NOTES_STORAGE_KEY)
  } catch {
    if (memoryDoc) {
      return { blocks: ensureNonEmptyBlocks(memoryDoc.blocks), updatedAt: memoryDoc.updatedAt }
    }
    const empty = createEmptyDocument()
    memoryDoc = empty
    return empty
  }

  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        const doc = parsed as Record<string, unknown>
        if (Array.isArray(doc.blocks) && doc.blocks.every(isValidBlock)) {
          const normalized: MyNotesDocument = {
            blocks: ensureNonEmptyBlocks(doc.blocks),
            updatedAt: typeof doc.updatedAt === 'string' ? doc.updatedAt : '',
          }
          memoryDoc = normalized
          return normalized
        }
      }
    } catch {
      // Self-heal corrupted JSON with a clean empty document.
    }
  }

  const empty = createEmptyDocument()
  saveToStorage(empty)
  return empty
}

export function saveMyNotesBlocks(
  blocks: readonly NoteEditorBlock[],
  referenceDate: Date = new Date(),
): MyNotesDocument {
  const doc: MyNotesDocument = {
    blocks: ensureNonEmptyBlocks(blocks),
    updatedAt: referenceDate.toISOString(),
  }
  saveToStorage(doc)
  notifyChange()
  return doc
}

export const myNotesService = {
  loadMyNotes,
  saveMyNotesBlocks,
  subscribe: subscribeMyNotesChanges,
  getRevision: getMyNotesRevision,
} as const
