import { useLocation } from 'react-router-dom'
import { Bell, Menu, Search } from 'lucide-react'

import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getRouteTitle } from '@/config/navigation'
import { useAppStore } from '@/stores/useAppStore'

export function AppHeader() {
  const { pathname } = useLocation()
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen)

  const currentSection = getRouteTitle(pathname)

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:h-20 sm:px-6 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={sidebarOpen}
          className="lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>

        <div className="min-w-0">
          <p className="type-secondary hidden sm:block">Workspace</p>
          <h1 className="type-section-title truncate text-foreground">{currentSection}</h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Search (coming soon)"
              className="hidden sm:inline-flex"
            >
              <Search className="size-[18px]" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Search (coming soon)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Notifications (coming soon)"
            >
              <Bell className="size-[18px]" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notifications (coming soon)</TooltipContent>
        </Tooltip>

        <ThemeToggle />
      </div>
    </header>
  )
}
