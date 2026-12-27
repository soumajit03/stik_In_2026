import { useState } from 'react'
import { Check, Palette } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NOTE_COLOR_IDS, NOTE_COLOR_PRESETS } from '@/features/notes/data/noteColors'
import type { NoteColorId } from '@/features/notes/types/note'
import { cn } from '@/utils/cn'

interface NoteColorPickerProps {
  noteTitle: string
  activeColor?: NoteColorId
  tabIndex?: number
  onSelectColor: (color: NoteColorId) => void
}

export function NoteColorPicker({
  noteTitle,
  activeColor = 'default',
  tabIndex = 0,
  onSelectColor,
}: NoteColorPickerProps) {
  const [open, setOpen] = useState(false)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          tabIndex={tabIndex}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Change color for "${noteTitle}"`}
          title="Change note color"
          className="size-8 text-muted-foreground hover:bg-foreground/8 hover:text-foreground sm:size-7"
        >
          <Palette className="size-3.5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        collisionPadding={12}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="w-auto min-w-[176px] p-2"
      >
        <DropdownMenuLabel className="px-1 pt-0 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Note color
        </DropdownMenuLabel>
        <div
          role="radiogroup"
          aria-label={`Color presets for "${noteTitle}"`}
          className="grid grid-cols-6 gap-1.5"
        >
          {NOTE_COLOR_IDS.map((colorId) => {
            const preset = NOTE_COLOR_PRESETS[colorId]
            const selected = activeColor === colorId
            return (
              <button
                key={colorId}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={preset.label}
                title={preset.label}
                data-note-color-option={colorId}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectColor(colorId)
                  setOpen(false)
                }}
                style={{
                  backgroundColor: preset.swatchVar,
                  borderColor: selected ? 'var(--ring)' : 'transparent',
                }}
                className={cn(
                  'relative flex size-6 items-center justify-center rounded-full border-2 transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover',
                  selected && 'scale-105 ring-1 ring-ring/50',
                )}
              >
                {selected && (
                  <Check
                    className="size-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
