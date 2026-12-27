import { Outlet } from 'react-router-dom'

import { AppHeader } from '@/components/navigation/AppHeader'
import { MobileNavigation } from '@/components/navigation/MobileNavigation'
import { Sidebar } from '@/components/navigation/Sidebar'
import { NoteReminderHost } from '@/features/notes/components/NoteReminderHost'

export function AppLayout() {
  return (
    <div className="flex min-h-screen w-full bg-background text-foreground lg:h-screen lg:h-dvh lg:overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <Sidebar />
      <MobileNavigation />

      <div className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
        <AppHeader />
        <main
          id="main-content"
          className="min-w-0 flex-1 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto"
        >
          <Outlet />
        </main>
      </div>

      <NoteReminderHost />
    </div>
  )
}
