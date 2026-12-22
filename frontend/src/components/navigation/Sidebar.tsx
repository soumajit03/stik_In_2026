import { SidebarContent } from '@/components/navigation/SidebarContent'

export function Sidebar() {
  return (
    <aside
      aria-label="Primary sidebar"
      className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface p-6 lg:flex"
    >
      <SidebarContent />
    </aside>
  )
}
