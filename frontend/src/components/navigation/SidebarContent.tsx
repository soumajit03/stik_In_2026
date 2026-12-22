import { Link } from 'react-router-dom'
import { StickyNote } from 'lucide-react'

import { SidebarItem } from '@/components/navigation/SidebarItem'
import { UserProfileCard } from '@/components/navigation/UserProfileCard'
import { Separator } from '@/components/ui/separator'
import { primaryNavItems, settingsNavItem } from '@/config/navigation'

interface SidebarContentProps {
  onNavigate?: () => void
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/dashboard"
        onClick={onNavigate}
        className="mb-10 flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary">
          <StickyNote className="size-[22px] text-primary-foreground" aria-hidden="true" />
        </div>
        <span className="text-2xl font-bold tracking-tight text-foreground">
          StikIn<span className="text-primary">.</span>
        </span>
      </Link>

      <p className="type-label mb-3 px-1">Workspace</p>

      <nav aria-label="Workspace navigation" className="flex flex-1 flex-col gap-1.5">
        {primaryNavItems.map((item) => (
          <SidebarItem key={item.id} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-4 pt-2">
        <Separator />
        <nav aria-label="Settings navigation">
          <SidebarItem item={settingsNavItem} onNavigate={onNavigate} />
        </nav>
        <UserProfileCard onNavigate={onNavigate} />
      </div>
    </div>
  )
}
