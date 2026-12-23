import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { StatsGrid } from '@/features/dashboard/components/StatsGrid'
import { TodaysFocus } from '@/features/dashboard/components/TodaysFocus'
import { UpcomingDeadlines } from '@/features/dashboard/components/UpcomingDeadlines'
import { WelcomeSection } from '@/features/dashboard/components/WelcomeSection'
import type {
  CreateTaskInput,
  DashboardTask,
  UpdateTaskInput,
} from '@/features/dashboard/types/dashboard'
import { TaskFormDialog } from '@/features/tasks/components/TaskFormDialog'
import { useDashboardOverview } from '@/hooks/useDashboardData'
import { taskService } from '@/services/taskService'

export function DashboardPage() {
  const { stats, todaysFocus, upcomingDeadlines, attentionCount } = useDashboardOverview()
  const [createOpen, setCreateOpen] = useState(false)
  const createButtonRef = useRef<HTMLButtonElement | null>(null)

  const handleToggleComplete = (task: DashboardTask) => {
    taskService.toggleTaskCompletion(task.id)
  }

  const handleCreateSubmit = (data: CreateTaskInput | UpdateTaskInput) => {
    taskService.createTask(data as CreateTaskInput)
    setCreateOpen(false)
  }

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault()
    createButtonRef.current?.focus()
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] px-[var(--space-page-x)] py-[var(--space-page-y)] lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:gap-4 lg:overflow-hidden lg:px-6 lg:py-4 xl:gap-5 xl:px-7 xl:py-5">
      <WelcomeSection onCreateTask={() => setCreateOpen(true)} createButtonRef={createButtonRef} />

      <StatsGrid stats={stats} />

      <div className="grid grid-cols-1 gap-[var(--space-grid-gap)] lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:gap-4 xl:gap-5">
        <div className="min-h-0 min-w-0 lg:col-span-7">
          <TodaysFocus tasks={todaysFocus} onToggleComplete={handleToggleComplete} />
        </div>

        <div className="min-h-0 min-w-0 lg:col-span-5">
          <UpcomingDeadlines tasks={upcomingDeadlines} attentionCount={attentionCount} />
        </div>
      </div>

      <p className="type-meta mt-8 shrink-0 text-center lg:mt-0 lg:text-[11px] lg:leading-none">
        StikIn · Your productivity, your space. Sample data shown for preview.
        {stats.missed > 0 && (
          <>
            {' '}
            ·{' '}
            <Link to="/tasks" className="font-medium text-warning hover:underline">
              {stats.missed} missed {stats.missed === 1 ? 'task' : 'tasks'} in history
            </Link>
          </>
        )}
      </p>

      <TaskFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
        onSubmit={handleCreateSubmit}
        onCloseAutoFocus={handleCloseAutoFocus}
      />
    </div>
  )
}
