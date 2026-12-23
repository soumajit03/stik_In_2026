import { useState, type KeyboardEvent } from 'react'
import { Plus, Tag, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PRESET_TASK_TAGS } from '@/features/dashboard/types/dashboard'

interface TaskTagsInputProps {
  id?: string
  value: readonly string[]
  onChange: (nextTags: string[]) => void
  /** Existing tags collected across current tasks so users can quickly reuse them. */
  existingTags?: readonly string[]
}

const MAX_TAG_LENGTH = 24

export function TaskTagsInput({
  id = 'task-tags',
  value,
  onChange,
  existingTags = [],
}: TaskTagsInputProps) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  const selectedLower = new Set(value.map((tag) => tag.toLowerCase()))

  // Build deduplicated suggestions from presets + existing user tags (excluding already selected).
  const suggestions: string[] = []
  const seenSuggestions = new Set<string>()
  for (const candidate of [...PRESET_TASK_TAGS, ...existingTags]) {
    const trimmed = candidate.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (selectedLower.has(key) || seenSuggestions.has(key)) continue
    seenSuggestions.add(key)
    suggestions.push(trimmed)
  }

  const addTag = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return

    if (trimmed.length > MAX_TAG_LENGTH) {
      setError(`Tags must be ${MAX_TAG_LENGTH} characters or fewer.`)
      return
    }

    const existing = value.find((tag) => tag.toLowerCase() === trimmed.toLowerCase())
    if (existing) {
      setError(`Tag "${existing}" is already added.`)
      return
    }

    setError(null)
    onChange([...value, trimmed])
    setDraft('')
  }

  const removeTag = (tagToRemove: string) => {
    setError(null)
    onChange(value.filter((tag) => tag.toLowerCase() !== tagToRemove.toLowerCase()))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(draft)
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          Tags <span className="text-xs font-normal text-muted-foreground">(optional)</span>
        </label>
        {value.length > 0 && <span className="type-meta">{value.length} selected</span>}
      </div>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected tags">
          {value.map((tag) => (
            <li key={tag}>
              <Badge variant="brand" className="gap-1 py-0.5 pl-2 pr-1">
                <Tag className="size-3 shrink-0" aria-hidden="true" />
                <span className="max-w-[180px] truncate">{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full transition-colors outline-none hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={MAX_TAG_LENGTH + 4}
          onChange={(e) => {
            setDraft(e.target.value)
            if (error) setError(null)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Add a tag and press Enter"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-9"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => addTag(draft)}
          disabled={!draft.trim()}
          className="h-9 shrink-0 px-3"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add
        </Button>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Suggested tags">
          {suggestions.slice(0, 8).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTag(tag)}
              aria-label={`Add tag ${tag}`}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-secondary/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors outline-none hover:border-primary/40 hover:bg-primary-subtle hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-2.5" aria-hidden="true" />
              <span className="max-w-[140px] truncate">{tag}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
