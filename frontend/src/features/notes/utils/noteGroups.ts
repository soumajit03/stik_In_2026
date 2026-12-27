import {
  DEFAULT_NOTE_GROUP_ID,
  DEFAULT_NOTE_GROUP_NAME,
  type NoteGroup,
  type StickyNoteRecord,
} from '@/features/notes/types/note'

export function createDefaultNoteGroup(referenceDate: Date = new Date()): NoteGroup {
  return {
    id: DEFAULT_NOTE_GROUP_ID,
    name: DEFAULT_NOTE_GROUP_NAME,
    isDefault: true,
    createdAt: referenceDate.toISOString(),
  }
}

export function resolveNoteGroupId(
  note: Pick<StickyNoteRecord, 'groupId'>,
  validGroupIds: ReadonlySet<string>,
): string {
  if (note.groupId && validGroupIds.has(note.groupId)) {
    return note.groupId
  }
  return DEFAULT_NOTE_GROUP_ID
}

export function ensureDefaultGroup(
  groups: readonly NoteGroup[],
  referenceDate: Date = new Date(),
): NoteGroup[] {
  const seen = new Set<string>()
  let defaultGroup: NoteGroup | null = null
  const custom: NoteGroup[] = []

  for (const group of groups) {
    if (!group || typeof group.id !== 'string' || !group.id.trim()) continue
    if (seen.has(group.id)) continue
    seen.add(group.id)

    if (group.id === DEFAULT_NOTE_GROUP_ID) {
      defaultGroup = {
        ...group,
        id: DEFAULT_NOTE_GROUP_ID,
        name: DEFAULT_NOTE_GROUP_NAME,
        isDefault: true,
      }
      continue
    }

    const trimmedName = typeof group.name === 'string' ? group.name.trim() : ''
    if (!trimmedName) continue

    custom.push({
      id: group.id,
      name: trimmedName,
      createdAt:
        typeof group.createdAt === 'string' && group.createdAt
          ? group.createdAt
          : referenceDate.toISOString(),
    })
  }

  return [defaultGroup ?? createDefaultNoteGroup(referenceDate), ...custom]
}

export function countNotesByGroup(
  notes: readonly StickyNoteRecord[],
  groups: readonly NoteGroup[],
): Record<string, number> {
  const validIds = new Set(groups.map((g) => g.id))
  const counts: Record<string, number> = {}
  for (const group of groups) {
    counts[group.id] = 0
  }
  for (const note of notes) {
    const gid = resolveNoteGroupId(note, validIds)
    counts[gid] = (counts[gid] ?? 0) + 1
  }
  return counts
}
