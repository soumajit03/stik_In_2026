import { Badge } from '@/components/ui/badge'
import { RecentActivity } from '@/features/dashboard/components/RecentActivity'
import { useRecentActivity } from '@/hooks/useDashboardData'

export function ActivityPage() {
  const activityItems = useRecentActivity()

  return (
    <div className="mx-auto w-full max-w-5xl px-[var(--space-page-x)] py-[var(--space-page-y)] lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:px-6 lg:py-5">
      <div className="mb-5 flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="type-page-title text-foreground">Activity</h2>
          <p className="type-secondary mt-1.5">
            Latest updates and events across your StikIn workspace.
          </p>
        </div>
        <Badge variant="outline">Local activity</Badge>
      </div>

      <div className="min-h-0 lg:flex-1">
        <RecentActivity items={activityItems} />
      </div>
    </div>
  )
}
