import type { NoteColorId, NoteGroup, StickyNoteRecord } from '@/features/notes/types/note'
import type { NoteEditorBlock } from '@/features/notes/utils/noteBlocks'
import { resolveNoteGroupId } from '@/features/notes/utils/noteGroups'

export type NotePinnedFilter = 'all' | 'pinned' | 'unpinned'

export interface NoteSearchQuery {
  text: string
  groupId: string // 'all' or specific group id (including 'general')
  color: 'all' | NoteColorId
  pinned: NotePinnedFilter
}

export const DEFAULT_NOTE_SEARCH_QUERY: NoteSearchQuery = {
  text: '',
  groupId: 'all',
  color: 'all',
  pinned: 'all',
}

export interface NoteSearchResult {
  notes: StickyNoteRecord[]
  matchedBlockIds: string[]
  hasActiveQuery: boolean
  activeFilterCount: number
}

/**
 * Search contract decoupling Sticky Notes UI from the search engine.
 * Local execution runs today; Spring Boot + Elasticsearch can implement
 * the same query contract later without rewriting UI components.
 */
export interface NoteSearchAdapter {
  readonly name: string
  executeQuery: (
    notes: readonly StickyNoteRecord[],
    groups: readonly NoteGroup[],
    blocks: readonly NoteEditorBlock[],
    query: NoteSearchQuery,
  ) => NoteSearchResult
}

function tokenizeQuery(text: string): string[] {
  return text
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0)
}

function matchesAllTokens(haystack: string, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true
  const normalized = haystack.toLowerCase()
  return tokens.every((token) => normalized.includes(token))
}

export function countActiveNoteFilters(query: NoteSearchQuery): number {
  let count = 0
  if (query.color !== 'all') count += 1
  if (query.pinned !== 'all') count += 1
  if (query.groupId !== 'all') count += 1
  return count
}

export function hasAnyNoteQuery(query: NoteSearchQuery): boolean {
  return query.text.trim().length > 0 || countActiveNoteFilters(query) > 0
}

/**
 * Pure, non-mutating local note search and filtering engine.
 * Searches across note titles, note content (including list lines), and Quick pad blocks.
 */
export function executeNoteQuery(
  notes: readonly StickyNoteRecord[],
  groups: readonly NoteGroup[],
  blocks: readonly NoteEditorBlock[],
  query: NoteSearchQuery,
): NoteSearchResult {
  const tokens = tokenizeQuery(query.text)
  const validGroupIds = new Set(groups.map((g) => g.id))

  const matchedNotes = notes.filter((note) => {
    // Group facet
    if (query.groupId !== 'all') {
      const resolvedGroup = resolveNoteGroupId(note, validGroupIds)
      if (resolvedGroup !== query.groupId) return false
    }

    // Color facet
    if (query.color !== 'all') {
      const resolvedColor: NoteColorId = note.color ?? 'default'
      if (resolvedColor !== query.color) return false
    }

    // Pinned facet
    if (query.pinned === 'pinned' && !note.pinned) return false
    if (query.pinned === 'unpinned' && Boolean(note.pinned)) return false

    // Text tokens across title & content (including numbered-list items embedded in content)
    if (tokens.length > 0) {
      const haystack = `${note.title}\n${note.content}`
      if (!matchesAllTokens(haystack, tokens)) return false
    }

    return true
  })

  // Also match Quick pad blocks (paragraphs and numbered-list items) when searching text.
  const matchedBlockIds =
    tokens.length === 0
      ? []
      : blocks
          .filter((block) => block.text.trim().length > 0 && matchesAllTokens(block.text, tokens))
          .map((block) => block.id)

  return {
    notes: matchedNotes,
    matchedBlockIds,
    hasActiveQuery: hasAnyNoteQuery(query),
    activeFilterCount: countActiveNoteFilters(query),
  }
}

export const localNoteSearchAdapter: NoteSearchAdapter = {
  name: 'local-notes-search',
  executeQuery: executeNoteQuery,
}

export const noteSearchService: NoteSearchAdapter = localNoteSearchAdapter
