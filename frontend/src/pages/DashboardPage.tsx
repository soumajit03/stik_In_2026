import { ProductivityOverview } from '@/features/dashboard/components/ProductivityOverview'
import { RecentActivity } from '@/features/dashboard/components/RecentActivity'
import { StatsGrid } from '@/features/dashboard/components/StatsGrid'
import { TodaysFocus } from '@/features/dashboard/components/TodaysFocus'
import { UpcomingDeadlines } from '@/features/dashboard/components/UpcomingDeadlines'
import { WelcomeSection } from '@/features/dashboard/components/WelcomeSection'
import {
  MOCK_RECENT_ACTIVITY,
  MOCK_TASKS,
  MOCK_WEEKLY_PRODUCTIVITY,
  computeDashboardStats,
} from '@/features/dashboard/data/dashboardMockData'

export function DashboardPage() {
  const stats = computeDashboardStats(MOCK_TASKS)
  const todaysFocusTasks = MOCK_TASKS.filter((task) => task.isTodayFocus)
  const upcomingDeadlines = MOCK_TASKS.filter(
    (task) => task.isUpcomingDeadline && task.status !== 'completed',
  )

  return (
    <div className="mx-auto max-w-7xl px-[var(--space-page-x)] py-[var(--space-page-y)]">
      <WelcomeSection />

      <StatsGrid stats={stats} />

      <div className="grid grid-cols-1 gap-[var(--space-grid-gap)] xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-[var(--space-grid-gap)] xl:col-span-2">
          <TodaysFocus tasks={todaysFocusTasks} />
          <ProductivityOverview data={MOCK_WEEKLY_PRODUCTIVITY} />
        </div>

        <div className="flex min-w-0 flex-col gap-[var(--space-grid-gap)]">
          <UpcomingDeadlines tasks={upcomingDeadlines} />
          <RecentActivity items={MOCK_RECENT_ACTIVITY} />
        </div>
      </div>

      <p className="type-meta mt-10 text-center">
        StikIn · Your productivity, your space. Sample data shown for preview.
      </p>
    </div>
  )
}
