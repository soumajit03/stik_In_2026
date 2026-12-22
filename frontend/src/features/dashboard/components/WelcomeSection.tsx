import { QuickActions } from '@/features/dashboard/components/QuickActions'
import { formatCurrentDate, getTimeGreeting } from '@/features/dashboard/data/dashboardMockData'

export function WelcomeSection() {
  const now = new Date()
  const greeting = getTimeGreeting(now)
  const dateLabel = formatCurrentDate(now)

  return (
    <section
      aria-labelledby="dashboard-greeting"
      className="mb-[var(--space-section-gap)] flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"
    >
      <div className="min-w-0">
        <p className="type-secondary mb-1.5">
          <time dateTime={now.toISOString().slice(0, 10)}>{dateLabel}</time>
        </p>
        <h2 id="dashboard-greeting" className="type-page-title text-foreground">
          {greeting}{' '}
          <span className="text-success dark:text-primary">Let&apos;s make today productive.</span>
        </h2>
        <p className="type-secondary mt-2">
          Your overview at a glance — focus on what matters most.
        </p>
      </div>

      <QuickActions />
    </section>
  )
}
