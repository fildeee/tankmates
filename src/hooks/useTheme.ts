import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

/** Must match the inline script in index.html that applies the saved theme before first paint. */
export const THEME_STORAGE_KEY = 'tankmates:theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const THEME_EVENT = 'tankmates:theme-change'

function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  window.addEventListener(THEME_EVENT, onChange)
  return () => {
    media.removeEventListener('change', onChange)
    window.removeEventListener(THEME_EVENT, onChange)
  }
}

/** The active theme (the user's choice, else the system setting) and a toggle that remembers the choice. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'light' as Theme)

  const toggle = useCallback(() => {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Not remembered across visits, but the switch still works.
    }
    window.dispatchEvent(new Event(THEME_EVENT))
  }, [])

  return [theme, toggle] as const
}
