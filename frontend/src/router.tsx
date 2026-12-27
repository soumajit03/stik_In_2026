import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import App from '@/App'
import { allRouteConfigs } from '@/config/navigation'
import {
  ActivityPage,
  AnalyticsPage,
  CalendarPage,
  NotesPage,
  TasksPage,
} from '@/config/routePages'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RoutePlaceholder } from '@/pages/RoutePlaceholder'

function withRouteSuspense(node: ReactNode) {
  return <Suspense fallback={null}>{node}</Suspense>
}

const dedicatedRouteIds = new Set([
  'dashboard',
  'tasks',
  'activity',
  'analytics',
  'calendar',
  'notes',
])
const placeholderRoutes = allRouteConfigs.filter((route) => !dedicatedRouteIds.has(route.id))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },
      {
        path: 'tasks',
        element: withRouteSuspense(<TasksPage />),
      },
      {
        path: 'activity',
        element: withRouteSuspense(<ActivityPage />),
      },
      {
        path: 'analytics',
        element: withRouteSuspense(<AnalyticsPage />),
      },
      {
        path: 'calendar',
        element: withRouteSuspense(<CalendarPage />),
      },
      {
        path: 'notes',
        element: withRouteSuspense(<NotesPage />),
      },
      ...placeholderRoutes.map((route) => ({
        path: route.path.replace(/^\//, ''),
        element: <RoutePlaceholder route={route} />,
      })),
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])
