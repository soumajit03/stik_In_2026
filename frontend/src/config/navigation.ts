import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Settings,
  StickyNote,
  Trophy,
  User,
} from 'lucide-react'

export interface NavRouteConfig {
  id: string
  label: string
  path: string
  description: string
  icon: LucideIcon
  matchPaths?: readonly string[]
}

export const primaryNavItems: readonly NavRouteConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    matchPaths: ['/', '/dashboard'],
    description: 'Overview of your tasks, focus areas, and quick notes.',
    icon: LayoutDashboard,
  },
  {
    id: 'tasks',
    label: 'My Tasks',
    path: '/tasks',
    description: 'Organize, prioritize, and track your tasks in one place.',
    icon: CheckSquare,
  },
  {
    id: 'notes',
    label: 'Sticky Notes',
    path: '/notes',
    description: 'Capture quick ideas, reminders, and loose thoughts.',
    icon: StickyNote,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    path: '/calendar',
    description: 'Plan schedules, deadlines, and upcoming reminders.',
    icon: CalendarDays,
  },
  {
    id: 'achievements',
    label: 'Achievements',
    path: '/achievements',
    description: 'Track streaks, milestones, and progression trophies.',
    icon: Trophy,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    description: 'Review productivity trends and completion insights.',
    icon: BarChart3,
  },
] as const

export const settingsNavItem: NavRouteConfig = {
  id: 'settings',
  label: 'Settings',
  path: '/settings',
  description: 'Manage appearance, preferences, and workspace configuration.',
  icon: Settings,
}

export const profileNavItem: NavRouteConfig = {
  id: 'profile',
  label: 'Profile',
  path: '/profile',
  description: 'View your account profile and workspace summary.',
  icon: User,
}

export const allRouteConfigs: readonly NavRouteConfig[] = [
  ...primaryNavItems,
  settingsNavItem,
  profileNavItem,
]

export function isRouteActive(item: NavRouteConfig, pathname: string): boolean {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/'
  if (item.matchPaths) {
    return item.matchPaths.includes(normalized)
  }
  return normalized === item.path || normalized.startsWith(`${item.path}/`)
}

export function getRouteTitle(pathname: string): string {
  const matched = allRouteConfigs.find((item) => isRouteActive(item, pathname))
  return matched ? matched.label : 'Page Not Found'
}
