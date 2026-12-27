import { useMemo, useSyncExternalStore } from 'react'

import { noteService } from '@/services/noteService'

function useNoteRevision(): number {
  return useSyncExternalStore(
    noteService.subscribe,
    noteService.getRevision,
    noteService.getRevision,
  )
}

export function useNotes() {
  const revision = useNoteRevision()
  return useMemo(() => {
    void revision
    return noteService.getNotes()
  }, [revision])
}

export function useNoteGroups() {
  const revision = useNoteRevision()
  return useMemo(() => {
    void revision
    return noteService.getGroups()
  }, [revision])
}
