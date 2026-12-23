import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Plus, StickyNote } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface QuickActionsProps {
  onCreateTask?: () => void
  createButtonRef?: RefObject<HTMLButtonElement | null>
}

export function QuickActions({ onCreateTask, createButtonRef }: QuickActionsProps) {
  return (
    <div className="contents lg:flex lg:shrink-0 lg:flex-nowrap lg:items-center lg:gap-1.5 xl:gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          {onCreateTask ? (
            <Button
              ref={createButtonRef}
              type="button"
              size="default"
              onClick={onCreateTask}
              className="h-10 lg:h-8 lg:px-2.5 lg:text-xs xl:h-9 xl:px-3.5 xl:text-sm"
            >
              <Plus aria-hidden="true" />
              Create Task
            </Button>
          ) : (
            <Button
              asChild
              size="default"
              className="h-10 lg:h-8 lg:px-2.5 lg:text-xs xl:h-9 xl:px-3.5 xl:text-sm"
            >
              <Link to="/tasks" aria-label="Create task (opens My Tasks)">
                <Plus aria-hidden="true" />
                Create Task
              </Link>
            </Button>
          )}
        </TooltipTrigger>
        <TooltipContent>
          {onCreateTask
            ? 'Create a new task right from the Dashboard'
            : 'Open My Tasks to create and manage tasks'}
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            asChild
            variant="outline"
            size="default"
            className="h-10 lg:h-8 lg:px-2.5 lg:text-xs xl:h-9 xl:px-3.5 xl:text-sm"
          >
            <Link to="/notes" aria-label="Create note (opens Sticky Notes placeholder)">
              <StickyNote aria-hidden="true" />
              Create Note
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Opens Sticky Notes (creation coming in a future sprint)</TooltipContent>
      </Tooltip>

      <Button
        asChild
        variant="outline"
        size="default"
        className="h-10 lg:h-8 lg:px-2.5 lg:text-xs xl:h-9 xl:px-3.5 xl:text-sm"
      >
        <Link to="/calendar">
          <CalendarDays aria-hidden="true" />
          View Calendar
        </Link>
      </Button>
    </div>
  )
}
