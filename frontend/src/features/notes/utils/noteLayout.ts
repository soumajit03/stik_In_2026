import type { StickyNoteLayout, StickyNoteRecord } from '@/features/notes/types/note'

export const MIN_NOTE_WIDTH = 210
export const MIN_NOTE_HEIGHT = 148
export const DEFAULT_NOTE_HEIGHT = 176
export const NOTE_CANVAS_GAP = 14
export const NOTE_CANVAS_PAD = 0
export const CANVAS_FREEFORM_MIN_WIDTH = 520

/**
 * Returns notes sorted with pinned notes first, preserving relative order inside each group.
 */
export function sortNotesPinnedFirst(notes: readonly StickyNoteRecord[]): StickyNoteRecord[] {
  const pinned: StickyNoteRecord[] = []
  const regular: StickyNoteRecord[] = []
  for (const note of notes) {
    if (note.pinned) pinned.push(note)
    else regular.push(note)
  }
  return [...pinned, ...regular]
}

export function isValidNoteLayout(value: unknown): value is StickyNoteLayout {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.x === 'number' &&
    Number.isFinite(record.x) &&
    typeof record.y === 'number' &&
    Number.isFinite(record.y) &&
    typeof record.width === 'number' &&
    Number.isFinite(record.width) &&
    typeof record.height === 'number' &&
    Number.isFinite(record.height) &&
    record.width >= 100 &&
    record.height >= 100
  )
}

/**
 * Computes default grid column count & card width for a given canvas width.
 */
export function getAutoGridMetrics(containerWidth: number): { cols: number; cardWidth: number } {
  const usable = Math.max(MIN_NOTE_WIDTH, containerWidth - NOTE_CANVAS_PAD * 2)
  let cols = 1
  if (usable >= 980) cols = 4
  else if (usable >= 700) cols = 3
  else if (usable >= CANVAS_FREEFORM_MIN_WIDTH) cols = 2

  const cardWidth = Math.max(
    MIN_NOTE_WIDTH,
    Math.floor((usable - NOTE_CANVAS_GAP * (cols - 1)) / cols),
  )
  return { cols, cardWidth }
}

/**
 * Clamps a note's position and dimensions so it stays accessible inside the canvas width
 * and never vanishes above y = 0 or shrinks below minimum usable dimensions.
 */
export function clampNoteLayout(
  layout: StickyNoteLayout,
  containerWidth: number,
): StickyNoteLayout {
  const safeContainerWidth = Math.max(MIN_NOTE_WIDTH, Math.round(containerWidth))
  const width = Math.round(
    Math.min(Math.max(layout.width, MIN_NOTE_WIDTH), Math.max(MIN_NOTE_WIDTH, safeContainerWidth)),
  )
  const height = Math.round(Math.max(layout.height, MIN_NOTE_HEIGHT))
  const maxX = Math.max(0, safeContainerWidth - width)
  const x = Math.round(Math.min(Math.max(layout.x, 0), maxX))
  const y = Math.round(Math.max(layout.y, 0))
  return { x, y, width, height }
}

/**
 * Computes non-overlapping default layouts (pinned notes first) for all notes.
 */
export function computeAutoGridLayouts(
  notes: readonly StickyNoteRecord[],
  containerWidth: number,
): Record<string, StickyNoteLayout> {
  const ordered = sortNotesPinnedFirst(notes)
  const { cols, cardWidth } = getAutoGridMetrics(containerWidth)
  const colHeights = new Array<number>(cols).fill(NOTE_CANVAS_PAD)
  const result: Record<string, StickyNoteLayout> = {}

  ordered.forEach((note, index) => {
    const col = index % cols
    const height = Math.max(MIN_NOTE_HEIGHT, note.layout?.height ?? DEFAULT_NOTE_HEIGHT)
    const x = NOTE_CANVAS_PAD + col * (cardWidth + NOTE_CANVAS_GAP)
    const y = colHeights[col]
    result[note.id] = clampNoteLayout({ x, y, width: cardWidth, height }, containerWidth)
    colHeights[col] = y + height + NOTE_CANVAS_GAP
  })

  return result
}

function boxesOverlap(a: StickyNoteLayout, b: StickyNoteLayout): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

/**
 * Resolves effective display layout for every note:
 * - Preserves saved custom layout (clamped to current containerWidth)
 * - Places notes without a saved layout into the first open grid slot without stacking on top of each other
 */
export function resolveCanvasLayouts(
  notes: readonly StickyNoteRecord[],
  containerWidth: number,
): Record<string, StickyNoteLayout> {
  const ordered = sortNotesPinnedFirst(notes)
  const autoDefaults = computeAutoGridLayouts(ordered, containerWidth)
  const result: Record<string, StickyNoteLayout> = {}

  const placed: StickyNoteLayout[] = []
  for (const note of ordered) {
    if (note.layout) {
      const clamped = clampNoteLayout(note.layout, containerWidth)
      const wasSqueezed =
        clamped.x !== Math.round(note.layout.x) || clamped.width !== Math.round(note.layout.width)
      const overlaps = (box: StickyNoteLayout) => placed.some((other) => boxesOverlap(box, other))

      if (wasSqueezed && overlaps(clamped)) {
        // When a narrower viewport squeezes a saved desktop coordinate onto a sibling,
        // reflow cleanly to the next open auto-grid slot (or below placed notes) without
        // overwriting the saved desktop layout in storage.
        const fallbackCandidate = autoDefaults[note.id]
        const resolved = !overlaps(fallbackCandidate)
          ? fallbackCandidate
          : clampNoteLayout(
              {
                ...fallbackCandidate,
                y: placed.reduce((max, b) => Math.max(max, b.y + b.height), 0) + NOTE_CANVAS_GAP,
              },
              containerWidth,
            )
        result[note.id] = resolved
        placed.push(resolved)
      } else {
        result[note.id] = clamped
        placed.push(clamped)
      }
    }
  }

  for (const note of ordered) {
    if (result[note.id]) continue
    const candidate = autoDefaults[note.id]
    const overlapsExisting = (box: StickyNoteLayout) =>
      placed.some((other) => boxesOverlap(box, other))

    if (!overlapsExisting(candidate)) {
      result[note.id] = candidate
      placed.push(candidate)
    } else {
      const maxBottom = placed.reduce((max, b) => Math.max(max, b.y + b.height), 0)
      const fallback = clampNoteLayout(
        { ...candidate, y: maxBottom > 0 ? maxBottom + NOTE_CANVAS_GAP : 0 },
        containerWidth,
      )
      result[note.id] = fallback
      placed.push(fallback)
    }
  }

  return result
}

/**
 * Computes minimum canvas height required to comfortably contain every note without clipping.
 */
export function computeCanvasHeight(
  notes: readonly StickyNoteRecord[],
  layouts: Record<string, StickyNoteLayout>,
): number {
  let maxBottom = 0
  for (const note of notes) {
    const layout = layouts[note.id]
    if (!layout) continue
    maxBottom = Math.max(maxBottom, layout.y + layout.height)
  }
  return maxBottom > 0 ? Math.ceil(maxBottom + 6) : MIN_NOTE_HEIGHT
}
