export type NoteBlockType = 'paragraph' | 'numbered'

export interface NoteEditorBlock {
  id: string
  type: NoteBlockType
  text: string
}

let blockCounter = 0

export function generateBlockId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `blk-${crypto.randomUUID()}`
  }
  blockCounter += 1
  return `blk-${Date.now()}-${blockCounter}`
}

export function createBlock(
  type: NoteBlockType = 'paragraph',
  text = '',
  id?: string,
): NoteEditorBlock {
  return {
    id: id ?? generateBlockId(),
    type,
    text,
  }
}

export function ensureNonEmptyBlocks(blocks: readonly NoteEditorBlock[]): NoteEditorBlock[] {
  if (blocks.length === 0) {
    return [createBlock('paragraph', '')]
  }
  return blocks.map((b) => ({ ...b }))
}

/**
 * Computes the 1-based ordinal for a numbered block within its contiguous run.
 * Editing, inserting, toggling, or removing blocks automatically updates all numbers.
 */
export function getNumberedOrdinal(
  blocks: readonly NoteEditorBlock[],
  index: number,
): number | null {
  const target = blocks[index]
  if (!target || target.type !== 'numbered') return null
  let ordinal = 1
  for (let i = index - 1; i >= 0; i -= 1) {
    if (blocks[i].type === 'numbered') ordinal += 1
    else break
  }
  return ordinal
}

export function toggleBlockNumbered(
  blocks: readonly NoteEditorBlock[],
  blockId: string,
): NoteEditorBlock[] {
  return blocks.map((block) =>
    block.id === blockId
      ? { ...block, type: block.type === 'numbered' ? 'paragraph' : 'numbered' }
      : block,
  )
}

export interface BlockKeyResult {
  blocks: NoteEditorBlock[]
  focusBlockId: string
  caretOffset: number
}

/**
 * Handles Enter on a block:
 * - On an EMPTY numbered block: exits numbered-list mode (converts to paragraph).
 * - On a non-empty numbered block: splits at caret and creates the next numbered item.
 * - On a paragraph block: splits at caret and creates a new paragraph.
 */
export function handleEnterOnBlock(
  blocks: readonly NoteEditorBlock[],
  index: number,
  selectionStart: number,
  selectionEnd: number = selectionStart,
): BlockKeyResult {
  const current = blocks[index]
  if (!current) {
    const safe = ensureNonEmptyBlocks(blocks)
    return { blocks: safe, focusBlockId: safe[0].id, caretOffset: 0 }
  }

  // Pressing Enter on an empty numbered item (e.g., double Enter after typing an item) exits list mode.
  if (current.type === 'numbered' && current.text.length === 0) {
    const next = blocks.map((b, i) => (i === index ? { ...b, type: 'paragraph' as const } : b))
    return {
      blocks: next,
      focusBlockId: current.id,
      caretOffset: 0,
    }
  }

  const before = current.text.slice(0, selectionStart)
  const after = current.text.slice(selectionEnd)
  const newBlock = createBlock(current.type, after)

  const next: NoteEditorBlock[] = [
    ...blocks.slice(0, index),
    { ...current, text: before },
    newBlock,
    ...blocks.slice(index + 1),
  ]

  return {
    blocks: next,
    focusBlockId: newBlock.id,
    caretOffset: 0,
  }
}

/**
 * Handles Backspace on a block:
 * - On an EMPTY numbered block: exits numbered-list mode (converts to paragraph).
 * - At caret offset 0 of any non-first block (when selection is collapsed): merges into previous block.
 * - Otherwise returns null (let browser handle normal character deletion).
 */
export function handleBackspaceOnBlock(
  blocks: readonly NoteEditorBlock[],
  index: number,
  selectionStart: number,
  selectionEnd: number = selectionStart,
): BlockKeyResult | null {
  const current = blocks[index]
  if (!current) return null

  if (selectionStart !== selectionEnd) return null

  if (current.type === 'numbered' && current.text.length === 0) {
    const next = blocks.map((b, i) => (i === index ? { ...b, type: 'paragraph' as const } : b))
    return {
      blocks: next,
      focusBlockId: current.id,
      caretOffset: 0,
    }
  }

  if (selectionStart === 0 && index > 0) {
    const prev = blocks[index - 1]
    const mergedText = `${prev.text}${current.text}`
    const next: NoteEditorBlock[] = [
      ...blocks.slice(0, index - 1),
      { ...prev, text: mergedText },
      ...blocks.slice(index + 1),
    ]
    return {
      blocks: next,
      focusBlockId: prev.id,
      caretOffset: prev.text.length,
    }
  }

  return null
}

export function getBlocksSummary(blocks: readonly NoteEditorBlock[]): {
  nonEmptyCount: number
  hasContent: boolean
  preview: string
} {
  const nonEmpty = blocks.filter((b) => b.text.trim().length > 0)
  if (nonEmpty.length === 0) {
    return { nonEmptyCount: 0, hasContent: false, preview: '' }
  }
  const first = nonEmpty[0]
  const firstIdx = blocks.indexOf(first)
  const ord = getNumberedOrdinal(blocks, firstIdx)
  const prefix = ord !== null ? `${ord}. ` : ''
  return {
    nonEmptyCount: nonEmpty.length,
    hasContent: true,
    preview: `${prefix}${first.text.trim()}`,
  }
}
