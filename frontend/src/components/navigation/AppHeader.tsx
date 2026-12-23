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
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6 lg:h-[52px] lg:px-6 xl:h-14 xl:px-7">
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

        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="type-section-title truncate text-foreground">{currentSection}</h1>
          <p className="type-meta hidden sm:block">Workspace</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Search (coming soon)"
              className="hidden sm:inline-flex lg:size-9"
            >
              <Search className="size-4" aria-hidden="true" />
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
              className="lg:size-9"
            >
              <Bell className="size-4" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Notifications (coming soon)</TooltipContent>
        </Tooltip>

        <ThemeToggle className="lg:size-9" />
      </div>
    </header>
  )
}
