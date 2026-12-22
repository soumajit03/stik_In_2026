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
    <Card className="p-[var(--space-card)] transition-colors hover:border-muted-foreground/30">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="type-secondary truncate font-medium">{title}</span>
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            toneIconStyles[tone],
          )}
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </div>
      </div>
      <p className="text-3xl font-bold tracking-tight text-foreground">{formattedValue}</p>
      <p className="type-meta mt-1.5">{description}</p>
    </Card>
  )
}
