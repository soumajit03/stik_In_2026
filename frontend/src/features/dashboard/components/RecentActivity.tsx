import { Card } from '@/components/ui/card'
import { activityConfig } from '@/features/dashboard/data/activityConfig'
import type { ActivityItem } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface RecentActivityProps {
  items: readonly ActivityItem[]
}

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <Card className="flex min-h-0 flex-col p-[var(--space-card)] lg:h-full lg:overflow-hidden lg:p-3 [@media(min-height:820px)]:p-4">
      <div className="mb-4 shrink-0 lg:mb-1.5 [@media(min-height:820px)]:mb-2">
        <h3 className="type-section-title text-foreground lg:text-[15px] lg:leading-tight xl:text-base">
          Recent Activity
        </h3>
        <p className="type-secondary mt-0.5 lg:text-[11px] xl:text-xs">
          Latest sample workspace updates
        </p>
      </div>

      {items.length === 0 ? (
        <p className="type-meta border-t border-border py-8 text-center">
          No recent activity yet. Updates will appear here as you use StikIn.
        </p>
      ) : (
        <ul className="divide-y divide-border border-t border-border lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {items.map((item) => {
            const config = activityConfig[item.type]
            const Icon = config.icon

            return (
              <li key={item.id} className="flex items-start gap-3 py-3.5 sm:items-center">
                <div
                  className={cn(
                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg lg:mt-0 lg:size-6 lg:rounded-md',
                    config.className,
                  )}
                >
                  <Icon className="size-4 lg:size-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:justify-between lg:gap-2">
                  <p
                    title={item.description}
                    className="text-sm leading-snug text-foreground lg:truncate lg:text-[13px] lg:leading-tight"
                  >
                    {item.description}
                  </p>
                  <p className="type-meta mt-0.5 shrink-0 whitespace-nowrap lg:mt-0 lg:text-[11px]">
                    {item.timestamp}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
