import * as React from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown } from 'lucide-react'

import { cn } from '@/utils/cn'

export interface CustomSelectOption<T extends string = string> {
  value: T
  label: string
  description?: string
  dotClassName?: string
  disabled?: boolean
}

export interface CustomSelectProps<T extends string = string> {
  id?: string
  value: T
  onValueChange: (value: T) => void
  options: ReadonlyArray<CustomSelectOption<T>>
  placeholder?: string
  disabled?: boolean
  className?: string
  contentClassName?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-label'?: string
  'aria-required'?: boolean
}

export function CustomSelect<T extends string = string>({
  id,
  value,
  onValueChange,
  options,
  placeholder = 'Select an option',
  disabled = false,
  className,
  contentClassName,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-required': ariaRequired,
}: CustomSelectProps<T>) {
  const [open, setOpen] = React.useState(false)
  const selectedOption = options.find((opt) => opt.value === value)

  return (
    <DropdownMenuPrimitive.Root open={open} onOpenChange={setOpen}>
      <DropdownMenuPrimitive.Trigger asChild disabled={disabled}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          aria-required={ariaRequired}
          data-slot="custom-select-trigger"
          className={cn(
            'group flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-surface px-3 py-2 text-left text-sm text-foreground transition-colors outline-none',
            'hover:border-muted-foreground/50 hover:bg-surface-secondary/35',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
            'data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring/25',
            'aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {selectedOption?.dotClassName && (
              <span
                className={cn('size-2 shrink-0 rounded-full', selectedOption.dotClassName)}
                aria-hidden="true"
              />
            )}
            <span
              className={cn('truncate', !selectedOption && 'text-muted-foreground')}
              title={selectedOption?.label}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180 group-data-[state=open]:text-foreground"
          />
        </button>
      </DropdownMenuPrimitive.Trigger>

      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onEscapeKeyDown={(event) => {
            event.stopPropagation()
          }}
          className={cn(
            'z-[60] max-h-64 w-[var(--radix-dropdown-menu-trigger-width)] min-w-[11rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--shadow-overlay)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            contentClassName,
          )}
        >
          <DropdownMenuPrimitive.RadioGroup
            value={value}
            onValueChange={(nextValue) => {
              onValueChange(nextValue as T)
            }}
          >
            {options.map((option) => (
              <DropdownMenuPrimitive.RadioItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn(
                  'relative flex cursor-pointer select-none items-center gap-2 rounded-lg py-2 pl-2.5 pr-8 text-sm leading-snug outline-none transition-colors',
                  'focus:bg-surface-secondary focus:text-foreground',
                  'data-[state=checked]:bg-primary-subtle data-[state=checked]:font-medium data-[state=checked]:text-foreground',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
                )}
              >
                {option.dotClassName && (
                  <span
                    className={cn('size-2 shrink-0 rounded-full', option.dotClassName)}
                    aria-hidden="true"
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{option.label}</span>
                  {option.description && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {option.description}
                    </span>
                  )}
                </span>
                <span className="pointer-events-none absolute right-2.5 flex size-4 items-center justify-center">
                  <DropdownMenuPrimitive.ItemIndicator>
                    <Check className="size-3.5 text-success dark:text-primary" aria-hidden="true" />
                  </DropdownMenuPrimitive.ItemIndicator>
                </span>
              </DropdownMenuPrimitive.RadioItem>
            ))}
          </DropdownMenuPrimitive.RadioGroup>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  )
}
