import { CalendarClock, CheckCircle2, PlusCircle, StickyNote } from 'lucide-react'

import { Card } from '@/components/ui/card'
import type { ActivityItem, ActivityType } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface RecentActivityProps {
  items: readonly ActivityItem[]
}

const activityConfig: Record<ActivityType, { icon: typeof CheckCircle2; className: string }> = {
  task_completed: {
    icon: CheckCircle2,
    className: 'bg-success/12 text-success',
  },
  task_created: {
    icon: PlusCircle,
    className: 'bg-primary-subtle text-success dark:text-primary',
  },
  note_created: {
    icon: StickyNote,
    className: 'bg-warning/12 text-warning',
  },
  deadline_updated: {
    icon: CalendarClock,
    className: 'bg-secondary text-muted-foreground',
  },
}

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <Card className="p-[var(--space-card)]">
      <div className="mb-5">
        <h3 className="type-section-title text-foreground">Recent Activity</h3>
        <p className="type-secondary mt-1">Latest sample workspace updates</p>
      </div>

      <ul className="divide-y divide-border border-t border-border">
        {items.map((item) => {
          const config = activityConfig[item.type]
          const Icon = config.icon

          return (
            <li key={item.id} className="flex items-start gap-3 py-3.5">
              <div
                className={cn(
                  'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg',
                  config.className,
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug text-foreground">{item.description}</p>
                <p className="type-meta mt-1">{item.timestamp}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
