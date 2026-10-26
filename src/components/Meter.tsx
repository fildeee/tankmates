import type { ReactNode } from 'react'
import type { Level } from '../lib/calculations'

const BAR: Record<Level, string> = {
  good: 'bg-good-bar',
  caution: 'bg-caution-bar',
  bad: 'bg-bad-bar',
}

const TEXT: Record<Level, string> = {
  good: 'text-good',
  caution: 'text-caution',
  bad: 'text-bad',
}

const WORD: Record<Level, string> = {
  good: 'Good',
  caution: 'Borderline',
  bad: 'Too much',
}

interface MeterProps {
  label: ReactNode
  /** Plain-text label for screen readers. */
  name: string
  percent: number
  level: Level
  /** Override the status word, e.g. "Too weak" for filtration. */
  statusText?: string
  caption?: ReactNode
}

export function Meter({ label, name, percent, level, statusText, caption }: MeterProps) {
  const shown = Math.round(percent)
  const status = statusText ?? WORD[level]
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className={`text-xl font-semibold tabular-nums ${TEXT[level]}`}>
          {shown}%<span className="sr-only">, {status}</span>
        </span>
      </div>
      <div
        role="meter"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.max(0, shown))}
        aria-valuetext={`${shown}%, ${status}`}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${BAR[level]}`}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <div className="mt-1 flex items-start justify-between gap-3 text-xs text-muted">
        <span>{caption}</span>
        <span className={`shrink-0 font-medium ${TEXT[level]}`} aria-hidden="true">
          {status}
        </span>
      </div>
    </div>
  )
}
