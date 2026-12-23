import { useMemo } from 'react'

import { ProductivityOverview } from '@/features/dashboard/components/ProductivityOverview'
import { dashboardService } from '@/services/dashboardService'

export function AnalyticsPage() {
  const summary = useMemo(() => dashboardService.getProductivitySummary(), [])

  return (
    <div className="mx-auto w-full max-w-6xl px-[var(--space-page-x)] py-[var(--space-page-y)] lg:px-6 lg:py-5">
      <div className="mb-5">
        <h2 className="type-page-title text-foreground">Analytics</h2>
        <p className="type-secondary mt-1.5">
          Productivity trends and completion insights for your workspace.
        </p>
      </div>

      <div className="lg:h-[360px]">
        <ProductivityOverview summary={summary} />
      </div>
    </div>
  )
}
