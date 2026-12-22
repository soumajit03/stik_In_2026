import { createBrowserRouter } from 'react-router-dom'

import App from '@/App'
import { allRouteConfigs } from '@/config/navigation'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RoutePlaceholder } from '@/pages/RoutePlaceholder'

const placeholderRoutes = allRouteConfigs.filter((route) => route.id !== 'dashboard')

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
