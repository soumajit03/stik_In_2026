import { Link } from 'react-router-dom'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { profileNavItem } from '@/config/navigation'
import { cn } from '@/utils/cn'

interface UserProfileCardProps {
  onNavigate?: () => void
  className?: string
}

export function UserProfileCard({ onNavigate, className }: UserProfileCardProps) {
  return (
    <Link
      to={profileNavItem.path}
      onClick={onNavigate}
      aria-label="Open profile"
      className={cn(
        'block rounded-xl border border-transparent bg-surface-secondary p-3.5 transition-colors outline-none hover:border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar',
        className,
      )}
    >
      <Avatar className="mb-2.5 size-8 border-primary/20">
        <AvatarFallback className="text-xs font-bold">S</AvatarFallback>
      </Avatar>
      <p className="text-sm font-semibold text-foreground">Welcome to StikIn</p>
      <p className="type-meta mt-0.5 leading-snug">StikIn · Your productivity, your space.</p>
    </Link>
  )
}
