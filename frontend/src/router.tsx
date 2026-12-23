import { createBrowserRouter } from 'react-router-dom'

import App from '@/App'
import { allRouteConfigs } from '@/config/navigation'
import { ActivityPage } from '@/pages/ActivityPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { CalendarPage } from '@/pages/CalendarPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RoutePlaceholder } from '@/pages/RoutePlaceholder'
import { TasksPage } from '@/pages/TasksPage'

const dedicatedRouteIds = new Set(['dashboard', 'tasks', 'activity', 'analytics', 'calendar'])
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
        element: <TasksPage />,
      },
      {
        path: 'activity',
        element: <ActivityPage />,
      },
      {
        path: 'analytics',
        element: <AnalyticsPage />,
      },
      {
        path: 'calendar',
        element: <CalendarPage />,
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
