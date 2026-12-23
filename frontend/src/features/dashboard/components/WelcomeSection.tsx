import type { RefObject } from 'react'

import { QuickActions } from '@/features/dashboard/components/QuickActions'
import { formatCurrentDate, getTimeGreeting } from '@/features/dashboard/data/dashboardMockData'
import { toLocalIsoDate } from '@/services/taskSelectors'

interface WelcomeSectionProps {
  onCreateTask?: () => void
  createButtonRef?: RefObject<HTMLButtonElement | null>
}

export function WelcomeSection({ onCreateTask, createButtonRef }: WelcomeSectionProps) {
  const now = new Date()
  const greeting = getTimeGreeting(now)
  const dateLabel = formatCurrentDate(now)

  return (
    <section
      aria-labelledby="dashboard-greeting"
      className="mb-[var(--space-section-gap)] flex shrink-0 flex-col gap-3 lg:mb-0 lg:flex-row lg:items-center lg:justify-between lg:gap-4"
    >
      <div className="min-w-0">
        <h2
          id="dashboard-greeting"
          className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl lg:text-xl xl:text-2xl"
        >
          {greeting}{' '}
          <span className="hidden text-success xl:inline dark:text-primary">
            Let&apos;s make today productive.
          </span>
        </h2>
        <p className="type-secondary mt-1 lg:mt-0.5 lg:text-xs">
          <time dateTime={toLocalIsoDate(now)}>{dateLabel}</time>
          <span className="mx-1.5 xl:hidden" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-success xl:hidden dark:text-primary">
            Let&apos;s make today productive.
          </span>
          <span className="mx-1.5 hidden xl:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden xl:inline">Focus on what matters most.</span>
        </p>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap lg:gap-1.5 xl:gap-2">
        <QuickActions onCreateTask={onCreateTask} createButtonRef={createButtonRef} />
      </div>
    </section>
  )
}
