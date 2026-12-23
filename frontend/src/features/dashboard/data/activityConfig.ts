import {
  Ban,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  Pencil,
  PlusCircle,
  StickyNote,
  Trash2,
} from 'lucide-react'

import type { ActivityType } from '@/features/dashboard/types/dashboard'

export const activityConfig: Record<
  ActivityType,
  { icon: typeof CheckCircle2; className: string }
> = {
  task_completed: {
    icon: CheckCircle2,
    className: 'bg-success/12 text-success',
  },
  task_created: {
    icon: PlusCircle,
    className: 'bg-primary-subtle text-success dark:text-primary',
  },
  task_updated: {
    icon: Pencil,
    className: 'bg-secondary text-foreground',
  },
  task_deleted: {
    icon: Trash2,
    className: 'bg-destructive/12 text-destructive',
  },
  task_missed: {
    icon: CalendarX2,
    className: 'bg-warning/12 text-warning',
  },
  series_stopped: {
    icon: Ban,
    className: 'bg-secondary text-muted-foreground',
  },
  note_created: {
    icon: StickyNote,
    className: 'bg-warning/12 text-warning',
  },
  deadline_updated: {
    icon: CalendarClock,
    className: 'bg-secondary text-muted-foreground',
  },
}
