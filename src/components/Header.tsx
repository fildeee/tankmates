import { APP_NAME, TAGLINE } from '../config'
import { useTheme } from '../hooks/useTheme'
import { MoonIcon, SunIcon } from './icons'

export function Logo({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tm-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22b5c9" />
          <stop offset="1" stopColor="#0e7490" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#tm-logo-bg)" />
      <path d="M8 46c6 3 12 3 18 0s12-3 18 0 10 3 12 1" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      <path d="M21 31c4-8 11-12 19-12 7 0 12 5 15 12-3 7-8 12-15 12-8 0-15-4-19-12z" fill="#ffffff" />
      <path d="M23 31 10 22v18z" fill="#ffffff" />
      <circle cx="46" cy="28" r="2.6" fill="#0e7490" />
      <circle cx="50" cy="12" r="3" fill="none" stroke="#ffffff" strokeWidth="2" />
      <circle cx="57" cy="7" r="1.8" fill="#ffffff" />
    </svg>
  )
}

export function Header() {
  const [theme, toggleTheme] = useTheme()
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <header className="shrink-0 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Logo className="size-8 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:gap-3">
          <h1 className="text-lg leading-tight font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="truncate text-xs text-muted sm:text-sm">{TAGLINE}</p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={label}
          title={label}
          className="btn-icon border border-line"
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  )
}
