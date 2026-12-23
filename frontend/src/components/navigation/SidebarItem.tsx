import { Link, useLocation } from 'react-router-dom'

import { isRouteActive, type NavRouteConfig } from '@/config/navigation'
import { cn } from '@/utils/cn'

interface SidebarItemProps {
  item: NavRouteConfig
  onNavigate?: () => void
}

export function SidebarItem({ item, onNavigate }: SidebarItemProps) {
  const { pathname } = useLocation()
  const active = isRouteActive(item, pathname)
  const Icon = item.icon

  return (
    <Link
      to={item.path}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-10 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar lg:h-9',
        active
          ? 'bg-primary-subtle text-success dark:text-primary'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}
