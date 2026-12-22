import { Link } from 'react-router-dom'
import { CalendarDays, Plus, StickyNote } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function QuickActions() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button asChild size="default" className="h-10 sm:h-11">
            <Link to="/tasks" aria-label="Create task (opens Tasks placeholder)">
              <Plus aria-hidden="true" />
              Create Task
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Opens Tasks (creation coming in a future sprint)</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button asChild variant="outline" size="default" className="h-10 sm:h-11">
            <Link to="/notes" aria-label="Create note (opens Sticky Notes placeholder)">
              <StickyNote aria-hidden="true" />
              Create Note
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Opens Sticky Notes (creation coming in a future sprint)</TooltipContent>
      </Tooltip>

      <Button asChild variant="outline" size="default" className="h-10 sm:h-11">
        <Link to="/calendar">
          <CalendarDays aria-hidden="true" />
          View Calendar
        </Link>
      </Button>
    </div>
  )
}
