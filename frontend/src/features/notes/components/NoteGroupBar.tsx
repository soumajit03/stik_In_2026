import { FolderPlus, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { NoteGroup } from '@/features/notes/types/note'
import { cn } from '@/utils/cn'

interface NoteGroupBarProps {
  groups: readonly NoteGroup[]
  counts: Record<string, number>
  totalCount: number
  selectedGroupId: string
  tabIndex?: number
  onSelectGroup: (groupId: string) => void
  onRequestCreate: () => void
  onRequestRename: (group: NoteGroup) => void
  onRequestDelete: (group: NoteGroup, noteCount: number) => void
}

export function NoteGroupBar({
  groups,
  counts,
  totalCount,
  selectedGroupId,
  tabIndex = 0,
  onSelectGroup,
  onRequestCreate,
  onRequestRename,
  onRequestDelete,
}: NoteGroupBarProps) {
  return (
    <div role="group" aria-label="Note groups" className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        tabIndex={tabIndex}
        aria-pressed={selectedGroupId === 'all'}
        data-group-pill="all"
        onClick={() => onSelectGroup('all')}
        className={cn(
          'inline-flex h-8 shrink-0 snap-start items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7',
          selectedGroupId === 'all'
            ? 'border-primary/50 bg-primary-subtle text-success dark:text-primary'
            : 'border-border bg-surface text-muted-foreground hover:bg-surface-secondary hover:text-foreground',
        )}
      >
        All
        <span className="text-[11px] tabular-nums opacity-80">{totalCount}</span>
      </button>

      {groups.map((group) => {
        const count = counts[group.id] ?? 0
        const active = selectedGroupId === group.id
        const isCustom = !group.isDefault && group.id !== 'general'

        return (
          <div
            key={group.id}
            data-group-pill={group.id}
            className={cn(
              'inline-flex h-8 shrink-0 snap-start items-center rounded-full border transition-colors sm:h-7',
              active
                ? 'border-primary/50 bg-primary-subtle text-success dark:text-primary'
                : 'border-border bg-surface text-muted-foreground hover:bg-surface-secondary hover:text-foreground',
            )}
          >
            <button
              type="button"
              tabIndex={tabIndex}
              aria-pressed={active}
              onClick={() => onSelectGroup(group.id)}
              className={cn(
                'inline-flex h-full items-center gap-1.5 rounded-l-full text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isCustom ? 'pl-2.5 pr-1' : 'rounded-r-full px-2.5',
              )}
            >
              <span className="max-w-[120px] truncate">{group.name}</span>
              <span className="text-[11px] tabular-nums opacity-80">{count}</span>
            </button>

            {isCustom && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    tabIndex={tabIndex}
                    aria-label={`Manage group "${group.name}"`}
                    className="inline-flex h-full w-7 items-center justify-center rounded-r-full opacity-75 transition-opacity outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring sm:w-6"
                  >
                    <MoreHorizontal className="size-3.5" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={4} className="min-w-[140px]">
                  <DropdownMenuItem onSelect={() => onRequestRename(group)}>
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => onRequestDelete(group, count)}
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Delete group
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )
      })}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        tabIndex={tabIndex}
        onClick={onRequestCreate}
        aria-label="Create note group"
        className="h-8 shrink-0 snap-start gap-1 rounded-full border border-dashed border-border px-2.5 text-xs text-muted-foreground hover:border-primary/45 hover:bg-surface-secondary hover:text-foreground sm:h-7"
      >
        <FolderPlus className="size-3.5" aria-hidden="true" />
        Group
      </Button>
    </div>
  )
}
