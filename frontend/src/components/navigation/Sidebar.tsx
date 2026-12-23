import { SidebarContent } from '@/components/navigation/SidebarContent'

export function Sidebar() {
  return (
    <aside
      aria-label="Primary sidebar"
      className="hidden h-full w-56 shrink-0 flex-col overflow-y-auto border-r border-border bg-sidebar p-4 lg:flex xl:w-60 xl:p-5"
    >
      <SidebarContent />
    </aside>
  )
}
