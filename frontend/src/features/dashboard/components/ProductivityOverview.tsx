import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { WeeklyProductivityPoint } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface ProductivityOverviewProps {
  data: readonly WeeklyProductivityPoint[]
}

export function ProductivityOverview({ data }: ProductivityOverviewProps) {
  const maxCompleted = Math.max(...data.map((point) => point.completed), 1)
  const totalCompleted = data.reduce((sum, point) => sum + point.completed, 0)
  const dailyAverage = (totalCompleted / Math.max(data.length, 1)).toFixed(1)
  const peakDay = data.reduce(
    (best, current) => (current.completed > best.completed ? current : best),
    data[0],
  )

  return (
    <Card className="p-[var(--space-card)]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="type-section-title text-foreground">Productivity Overview</h3>
          <p className="type-secondary mt-1">Tasks completed across the week</p>
        </div>
        <Badge variant="outline">Sample data</Badge>
      </div>

      <div
        role="img"
        aria-label={`Weekly sample completion chart totaling ${totalCompleted} tasks, averaging ${dailyAverage} tasks per day, peaking on ${peakDay.fullDay} with ${peakDay.completed} tasks.`}
        className="grid h-44 grid-cols-7 items-end gap-2 sm:gap-3"
      >
        {data.map((point) => {
          const heightPercent = Math.max(Math.round((point.completed / maxCompleted) * 100), 12)
          const isPeak = point.day === peakDay.day

          return (
            <Tooltip key={point.day}>
              <TooltipTrigger asChild>
                <div
                  tabIndex={0}
                  className="group flex h-full flex-col items-center justify-end gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    {point.completed}
                  </span>
                  <div className="flex h-28 w-full items-end overflow-hidden rounded-md bg-surface-secondary">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={cn(
                        'w-full rounded-md transition-opacity group-hover:opacity-90',
                        isPeak ? 'bg-primary' : 'bg-primary/50',
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      isPeak ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {point.day}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {point.fullDay}: {point.completed} completed (sample)
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
        <div className="min-w-0">
          <p className="type-meta truncate">Weekly total</p>
          <p className="mt-0.5 text-lg font-semibold text-foreground">{totalCompleted}</p>
        </div>
        <div className="min-w-0">
          <p className="type-meta truncate">Daily average</p>
          <p className="mt-0.5 text-lg font-semibold text-foreground">{dailyAverage}</p>
        </div>
        <div className="min-w-0">
          <p className="type-meta truncate">Peak day</p>
          <p className="mt-0.5 truncate text-lg font-semibold text-foreground">{peakDay.day}</p>
        </div>
      </div>
    </Card>
  )
}
