import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { ProductivitySummary } from '@/features/dashboard/types/dashboard'
import { cn } from '@/utils/cn'

interface ProductivityOverviewProps {
  summary: ProductivitySummary
}

export function ProductivityOverview({ summary }: ProductivityOverviewProps) {
  const { weekly, total, dailyAverage, peakDay } = summary
  const maxCompleted = Math.max(...weekly.map((point) => point.completed), 1)

  return (
    <Card className="flex min-h-0 flex-col p-[var(--space-card)] lg:h-full lg:overflow-hidden lg:p-3 [@media(min-height:820px)]:p-4">
      <div className="mb-4 flex shrink-0 flex-wrap items-start justify-between gap-2 lg:mb-1.5 [@media(min-height:820px)]:mb-2.5">
        <div className="min-w-0">
          <h3 className="type-section-title text-foreground lg:text-[15px] lg:leading-tight xl:text-base">
            Productivity Overview
          </h3>
          <p className="type-secondary mt-0.5 lg:text-[11px] xl:text-xs">
            Tasks completed across the week
          </p>
        </div>
        <Badge variant="outline" className="lg:px-2 lg:py-0 lg:text-[11px]">
          Sample data
        </Badge>
      </div>

      {weekly.length === 0 || !peakDay ? (
        <div className="flex flex-1 items-center justify-center border-t border-border py-10 text-center">
          <p className="type-meta">No productivity data available yet.</p>
        </div>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Weekly sample completion chart totaling ${total} tasks, averaging ${dailyAverage} tasks per day, peaking on ${peakDay.fullDay} with ${peakDay.completed} tasks.`}
            className="grid h-44 grid-cols-7 items-end gap-2 sm:gap-3 lg:h-auto lg:min-h-[64px] lg:flex-1"
          >
            {weekly.map((point) => {
              const heightPercent =
                point.completed === 0
                  ? 0
                  : Math.max(Math.round((point.completed / maxCompleted) * 100), 12)
              const isPeak = point.day === peakDay.day

              return (
                <Tooltip key={point.day}>
                  <TooltipTrigger asChild>
                    <div
                      tabIndex={0}
                      className="group flex h-full min-h-0 flex-col items-center justify-end gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring xl:gap-1.5"
                    >
                      <span className="shrink-0 text-xs font-medium leading-none text-muted-foreground transition-colors group-hover:text-foreground lg:text-[11px] xl:text-xs">
                        {point.completed}
                      </span>
                      <div className="flex h-28 w-full items-end overflow-hidden rounded-md bg-surface-secondary lg:h-auto lg:min-h-[36px] lg:flex-1">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            'w-full rounded-md transition-opacity group-hover:opacity-90',
                            isPeak ? 'bg-primary' : 'bg-primary/55',
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          'shrink-0 text-xs font-medium leading-none',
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

          <div className="mt-4 grid shrink-0 grid-cols-3 gap-3 border-t border-border pt-3 lg:mt-2 lg:flex lg:items-center lg:gap-6 lg:pt-2 [@media(min-height:820px)]:mt-3 [@media(min-height:820px)]:grid [@media(min-height:820px)]:pt-2.5">
            <div className="min-w-0 lg:flex lg:items-baseline lg:gap-2 [@media(min-height:820px)]:block">
              <p className="type-meta truncate lg:text-xs">Weekly total</p>
              <p className="mt-0.5 text-lg font-semibold leading-tight text-foreground lg:mt-0 lg:text-sm [@media(min-height:820px)]:mt-0.5 [@media(min-height:820px)]:text-base">
                {total}
              </p>
            </div>
            <div className="min-w-0 lg:flex lg:items-baseline lg:gap-2 [@media(min-height:820px)]:block">
              <p className="type-meta truncate lg:text-xs">Daily average</p>
              <p className="mt-0.5 text-lg font-semibold leading-tight text-foreground lg:mt-0 lg:text-sm [@media(min-height:820px)]:mt-0.5 [@media(min-height:820px)]:text-base">
                {dailyAverage}
              </p>
            </div>
            <div className="min-w-0 lg:flex lg:items-baseline lg:gap-2 [@media(min-height:820px)]:block">
              <p className="type-meta truncate lg:text-xs">Peak day</p>
              <p className="mt-0.5 truncate text-lg font-semibold leading-tight text-foreground lg:mt-0 lg:text-sm [@media(min-height:820px)]:mt-0.5 [@media(min-height:820px)]:text-base">
                {peakDay.day}
              </p>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}
