import { useEffect } from 'react'

import { AppLayout } from '@/layouts/AppLayout'
import { useAppStore } from '@/stores/useAppStore'

function App() {
  const theme = useAppStore((state) => state.theme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return <AppLayout />
}

export default App
