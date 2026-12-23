import type { LucideIcon } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { cn } from '@/utils/cn'

export type StatTone = 'default' | 'success' | 'warning' | 'destructive'

interface StatCardProps {
  title: string
  value: number
  description: string
  icon: LucideIcon
  tone?: StatTone
}

const toneIconStyles: Record<StatTone, string> = {
  default: 'bg-primary-subtle text-success dark:text-primary',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/12 text-warning',
  destructive: 'bg-destructive/12 text-destructive',
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = 'default',
}: StatCardProps) {
  const formattedValue = value.toString().padStart(2, '0')

  return (
    <Card className="p-[var(--space-card)] transition-colors hover:border-muted-foreground/30 lg:px-3.5 lg:py-2.5 xl:px-4 xl:py-3">
      <div className="mb-3 flex items-center justify-between gap-2 lg:mb-1">
        <span className="type-secondary truncate font-medium lg:text-xs">{title}</span>
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg lg:size-6',
            toneIconStyles[tone],
          )}
        >
          <Icon className="size-[18px] lg:size-3.5" aria-hidden="true" />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row lg:items-baseline lg:gap-2">
        <p className="text-3xl font-bold leading-none tracking-tight text-foreground lg:text-xl xl:text-2xl">
          {formattedValue}
        </p>
        <p className="type-meta mt-1.5 truncate lg:mt-0 lg:text-[11px] xl:text-xs">{description}</p>
      </div>
    </Card>
  )
}
