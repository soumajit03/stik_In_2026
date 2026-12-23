import { useMemo, useSyncExternalStore } from 'react'

import { dashboardService } from '@/services/dashboardService'
import { getTaskStoreRevision, subscribeTaskChanges } from '@/services/taskService'

function useTaskStoreRevision(): number {
  return useSyncExternalStore(subscribeTaskChanges, getTaskStoreRevision, getTaskStoreRevision)
}

export function useTasks() {
  const revision = useTaskStoreRevision()
  return useMemo(() => {
    void revision
    return dashboardService.getTasks()
  }, [revision])
}

export function useDashboardOverview() {
  const revision = useTaskStoreRevision()
  return useMemo(() => {
    void revision
    return dashboardService.getDashboardOverview()
  }, [revision])
}

export function useRecentActivity(limit?: number) {
  const revision = useTaskStoreRevision()
  return useMemo(() => {
    void revision
    return dashboardService.getRecentActivity(limit)
  }, [revision, limit])
}
