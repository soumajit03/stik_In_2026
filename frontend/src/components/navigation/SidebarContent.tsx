import { Link } from 'react-router-dom'

import { SidebarItem } from '@/components/navigation/SidebarItem'
import { UserProfileCard } from '@/components/navigation/UserProfileCard'
import { Separator } from '@/components/ui/separator'
import { primaryNavItems } from '@/config/navigation'

interface SidebarContentProps {
  onNavigate?: () => void
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/dashboard"
        onClick={onNavigate}
        className="mb-5 flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar lg:mb-4"
      >
        <img
          src="/favicon.svg"
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-lg object-contain"
        />
        <span className="text-xl font-bold tracking-tight text-foreground">
          StikIn<span className="text-primary">.</span>
        </span>
      </Link>

      <p className="type-label mb-2 px-1">Workspace</p>

      <nav aria-label="Workspace navigation" className="flex flex-1 flex-col gap-0.5 lg:gap-1">
        {primaryNavItems.map((item) => (
          <SidebarItem key={item.id} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="mt-3 flex flex-col gap-3 pt-2">
        <Separator />
        <UserProfileCard onNavigate={onNavigate} />
      </div>
    </div>
  )
}
