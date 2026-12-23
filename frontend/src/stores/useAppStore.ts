import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark'

const THEME_STORAGE_KEY = 'stikin-theme'
const LEGACY_THEME_STORAGE_KEY = 'stik-theme'

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') return stored

    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY)
    if (legacy === 'dark' || legacy === 'light') {
      window.localStorage.setItem(THEME_STORAGE_KEY, legacy)
      window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY)
      return legacy
    }
  } catch {
    return 'light'
  }

  return 'light'
}

function persistTheme(theme: ThemeMode) {
  if (typeof window === 'undefined') return
  document.documentElement.dataset.theme = theme
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY)
  } catch {
    // Ignore storage errors when localStorage is unavailable or blocked.
  }
}

interface AppState {
  theme: ThemeMode
  sidebarOpen: boolean
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
}

export const useAppStore = create<AppState>((set) => ({
  theme: getInitialTheme(),
  sidebarOpen: false,
  setTheme: (theme) => {
    persistTheme(theme)
    set({ theme })
  },
  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === 'light' ? 'dark' : 'light'
      persistTheme(next)
      return { theme: next }
    }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}))
