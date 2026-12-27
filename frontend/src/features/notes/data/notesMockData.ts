import {
  DEFAULT_NOTE_GROUP_ID,
  type NoteGroup,
  type StickyNoteRecord,
} from '@/features/notes/types/note'

/**
 * Starter sticky notes seeded only when local storage is empty or unparseable.
 * Replace with Spring Boot REST API responses during backend integration.
 */
export function createMockNotes(referenceDate: Date = new Date()): readonly StickyNoteRecord[] {
  const nowIso = referenceDate.toISOString()
  const hourAgoIso = new Date(referenceDate.getTime() - 60 * 60 * 1000).toISOString()
  const dayAgoIso = new Date(referenceDate.getTime() - 24 * 60 * 60 * 1000).toISOString()

  return [
    {
      id: 'note-01',
      title: 'Welcome to Sticky Notes',
      content:
        'Capture quick thoughts, meeting takeaways, checklists, and ideas here. Click any note card to edit its title or content.',
      groupId: DEFAULT_NOTE_GROUP_ID,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'note-02',
      title: 'Sprint 3 notes',
      content:
        '- Day 11: Notes CRUD & board\n- Day 12: Colors & pinning\n- Day 13: Drag, resize & layout\n- Day 14: Search & organization',
      groupId: DEFAULT_NOTE_GROUP_ID,
      createdAt: hourAgoIso,
      updatedAt: hourAgoIso,
    },
    {
      id: 'note-03',
      title: 'Quick ideas',
      content:
        'Keyboard shortcut for creating a note quickly.\nArchive completed scratch notes at end of week.',
      groupId: 'ideas',
      createdAt: dayAgoIso,
      updatedAt: dayAgoIso,
    },
  ]
}

export function createMockNoteGroups(referenceDate: Date = new Date()): readonly NoteGroup[] {
  const iso = referenceDate.toISOString()
  return [
    {
      id: DEFAULT_NOTE_GROUP_ID,
      name: 'General',
      isDefault: true,
      createdAt: iso,
    },
    {
      id: 'ideas',
      name: 'Ideas',
      createdAt: iso,
    },
  ]
}
