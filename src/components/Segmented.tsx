import type { KeyboardEvent } from 'react'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  hint?: string
}

interface SegmentedProps<T extends string> {
  label: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Stretch the segments to fill the row. */
  fill?: boolean
  describedBy?: string
}

/** A row of mutually exclusive buttons with radio-group keyboard behaviour (arrow keys move and select). */
export function Segmented<T extends string>({ label, options, value, onChange, fill, describedBy }: SegmentedProps<T>) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const index = options.findIndex((o) => o.value === value)
    const next = options[(index + step + options.length) % options.length]
    onChange(next.value)
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-describedby={describedBy}
      onKeyDown={onKeyDown}
      className={`${fill ? 'flex w-full' : 'inline-flex'} rounded-lg bg-surface-2 p-1`}
    >
      {options.map((o) => {
        const checked = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            data-value={o.value}
            title={o.hint}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`min-h-8 rounded-md text-sm font-medium transition-colors ${fill ? 'flex-1 px-1.5' : 'px-3'} ${
              checked ? 'bg-surface text-ink shadow-sm ring-1 ring-line' : 'text-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
