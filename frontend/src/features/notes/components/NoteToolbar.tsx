import { useState } from 'react'
import { LayoutGrid, Pin, Plus, Search, SlidersHorizontal, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NOTE_COLOR_IDS, NOTE_COLOR_PRESETS } from '@/features/notes/data/noteColors'
import type { NoteColorId } from '@/features/notes/types/note'
import type { NotePinnedFilter, NoteSearchQuery } from '@/services/noteSearchService'
import { cn } from '@/utils/cn'

interface NoteToolbarProps {
  query: NoteSearchQuery
  hasAnyQuery: boolean
  activeFilterCount: number
  hasCustomLayout: boolean
  showArrange: boolean
  tabIndex?: number
  onQueryChange: (patch: Partial<NoteSearchQuery>) => void
  onClearAll: () => void
  onArrange: () => void
  onCreateNote: () => void
}

const PIN_OPTIONS: { value: NotePinnedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pinned', label: 'Pinned' },
  { value: 'unpinned', label: 'Unpinned' },
]

export function NoteToolbar({
  query,
  hasAnyQuery,
  activeFilterCount,
  hasCustomLayout,
  showArrange,
  tabIndex = 0,
  onQueryChange,
  onClearAll,
  onArrange,
  onCreateNote,
}: NoteToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Non-group filter count for the collapsible panel badge
  const panelFilterCount = (query.color !== 'all' ? 1 : 0) + (query.pinned !== 'all' ? 1 : 0)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search input */}
        <div className="relative min-w-[180px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query.text}
            tabIndex={tabIndex}
            onChange={(e) => onQueryChange({ text: e.target.value })}
            placeholder="Search notes & lists..."
            aria-label="Search notes and numbered list items"
            className="h-8 bg-surface pr-7 pl-8 text-xs"
          />
          {query.text && (
            <button
              type="button"
              tabIndex={tabIndex}
              onClick={() => onQueryChange({ text: '' })}
              aria-label="Clear search"
              className="absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground outline-none hover:bg-surface-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Right controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            tabIndex={tabIndex}
            aria-expanded={filtersOpen}
            aria-label="Toggle note filters"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={cn(
              'h-8 gap-1.5 px-2.5 text-xs',
              (filtersOpen || panelFilterCount > 0) &&
                'border-primary/50 bg-primary-subtle text-success dark:text-primary',
            )}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Filters
            {panelFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                {panelFilterCount}
              </span>
            )}
          </Button>

          {hasAnyQuery && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              tabIndex={tabIndex}
              onClick={onClearAll}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
          )}

          {hasCustomLayout && showArrange && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              tabIndex={tabIndex}
              onClick={onArrange}
              aria-label="Reset note layout"
              title="Arrange notes neatly (pinned first)"
              className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Arrange</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            tabIndex={tabIndex}
            onClick={onCreateNote}
            className="h-8 gap-1.5 px-2.5 text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Create Note
          </Button>
        </div>
      </div>

      {filtersOpen && (
        <div
          aria-label="Note filters"
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-border bg-surface-secondary/35 px-3 py-2"
        >
          {/* Color filter swatches */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Color
            </span>
            <button
              type="button"
              tabIndex={tabIndex}
              aria-pressed={query.color === 'all'}
              onClick={() => onQueryChange({ color: 'all' })}
              className={cn(
                'h-7 rounded-full border px-2 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-6',
                query.color === 'all'
                  ? 'border-primary/50 bg-primary-subtle text-success dark:text-primary'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground',
              )}
            >
              All
            </button>
            {NOTE_COLOR_IDS.map((colorId: NoteColorId) => {
              const preset = NOTE_COLOR_PRESETS[colorId]
              const selected = query.color === colorId
              return (
                <button
                  key={colorId}
                  type="button"
                  tabIndex={tabIndex}
                  aria-label={`Filter by ${preset.label} color`}
                  aria-pressed={selected}
                  title={preset.label}
                  data-filter-color={colorId}
                  onClick={() => onQueryChange({ color: selected ? 'all' : colorId })}
                  style={{ backgroundColor: preset.swatchVar }}
                  className={cn(
                    'size-6 rounded-full border-2 transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:size-5',
                    selected ? 'scale-110 border-ring' : 'border-transparent',
                  )}
                />
              )
            })}
          </div>

          {/* Pin status filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Pin className="size-3" aria-hidden="true" />
              Status
            </span>
            {PIN_OPTIONS.map((option) => {
              const selected = query.pinned === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  tabIndex={tabIndex}
                  aria-pressed={selected}
                  data-filter-pin={option.value}
                  onClick={() => onQueryChange({ pinned: option.value })}
                  className={cn(
                    'h-6 rounded-full border px-2 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected
                      ? 'border-primary/50 bg-primary-subtle text-success dark:text-primary'
                      : 'border-border bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
