import { AlertCircle, CheckSquare, CircleCheck, Clock3 } from 'lucide-react'

import { StatCard, type StatTone } from '@/features/dashboard/components/StatCard'
import type { DashboardStats } from '@/features/dashboard/types/dashboard'

interface StatsGridProps {
  stats: DashboardStats
}

export function StatsGrid({ stats }: StatsGridProps) {
  const items: ReadonlyArray<{
    title: string
    value: number
    description: string
    icon: typeof CheckSquare
    tone: StatTone
  }> = [
    {
      title: 'Total Tasks',
      value: stats.total,
      description: 'Sample workspace',
      icon: CheckSquare,
      tone: 'default',
    },
    {
      title: 'Completed Tasks',
      value: stats.completed,
      description: 'Finished this cycle',
      icon: CircleCheck,
      tone: 'success',
    },
    {
      title: 'Pending Tasks',
      value: stats.pending,
      description: 'Waiting to finish',
      icon: Clock3,
      tone: 'warning',
    },
    {
      title: 'Overdue Tasks',
      value: stats.overdue,
      description: 'Need attention',
      icon: AlertCircle,
      tone: 'destructive',
    },
  ]

  return (
    <section
      aria-label="Overview statistics"
      className="mb-[var(--space-section-gap)] grid shrink-0 grid-cols-1 gap-[var(--space-grid-gap)] min-[420px]:grid-cols-2 lg:mb-0 lg:grid-cols-4 lg:gap-3 xl:gap-3.5"
    >
      {items.map((item) => (
        <StatCard
          key={item.title}
          title={item.title}
          value={item.value}
          description={item.description}
          icon={item.icon}
          tone={item.tone}
        />
      ))}
    </section>
  )
}
