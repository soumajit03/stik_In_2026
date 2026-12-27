import type { NoteColorId } from '@/features/notes/types/note'

export interface NoteColorPreset {
  readonly id: NoteColorId
  readonly label: string
  readonly surfaceVar: string
  readonly borderVar: string
  readonly accentVar: string
  readonly swatchVar: string
}

export const NOTE_COLOR_IDS: readonly NoteColorId[] = [
  'default',
  'sage',
  'amber',
  'sky',
  'rose',
  'lavender',
]

export const NOTE_COLOR_PRESETS: Record<NoteColorId, NoteColorPreset> = {
  default: {
    id: 'default',
    label: 'Default',
    surfaceVar: 'var(--surface)',
    borderVar: 'var(--border)',
    accentVar: 'rgba(34, 197, 94, 0.5)',
    swatchVar: 'var(--note-swatch-default)',
  },
  sage: {
    id: 'sage',
    label: 'Sage',
    surfaceVar: 'var(--note-sage-bg)',
    borderVar: 'var(--note-sage-border)',
    accentVar: 'var(--note-sage-accent)',
    swatchVar: 'var(--note-sage-accent)',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    surfaceVar: 'var(--note-amber-bg)',
    borderVar: 'var(--note-amber-border)',
    accentVar: 'var(--note-amber-accent)',
    swatchVar: 'var(--note-amber-accent)',
  },
  sky: {
    id: 'sky',
    label: 'Sky',
    surfaceVar: 'var(--note-sky-bg)',
    borderVar: 'var(--note-sky-border)',
    accentVar: 'var(--note-sky-accent)',
    swatchVar: 'var(--note-sky-accent)',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    surfaceVar: 'var(--note-rose-bg)',
    borderVar: 'var(--note-rose-border)',
    accentVar: 'var(--note-rose-accent)',
    swatchVar: 'var(--note-rose-accent)',
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender',
    surfaceVar: 'var(--note-lavender-bg)',
    borderVar: 'var(--note-lavender-border)',
    accentVar: 'var(--note-lavender-accent)',
    swatchVar: 'var(--note-lavender-accent)',
  },
}

export function isNoteColorId(value: unknown): value is NoteColorId {
  return typeof value === 'string' && NOTE_COLOR_IDS.includes(value as NoteColorId)
}

export function resolveNoteColor(color?: NoteColorId): NoteColorPreset {
  if (color && isNoteColorId(color)) {
    return NOTE_COLOR_PRESETS[color]
  }
  return NOTE_COLOR_PRESETS.default
}
