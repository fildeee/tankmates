import { useId, useState, type ReactNode } from 'react'

interface NumberFieldProps {
  label: ReactNode
  /** Current value in display units, or null for empty. */
  value: number | null
  onChange: (value: number | null) => void
  unit?: string
  decimals?: number
  placeholder?: string
  description?: ReactNode
  /** Show an empty box instead of 0. */
  blankZero?: boolean
  min?: number
  max?: number
  id?: string
  className?: string
}

const format = (value: number | null, decimals: number, blankZero: boolean) =>
  value == null || (blankZero && value === 0) ? '' : String(Math.round(value * 10 ** decimals) / 10 ** decimals)

/** Treat tiny float differences, and empty vs 0, as the same value. */
const sameValue = (a: number | null, b: number | null) =>
  (a ?? 0) === (b ?? 0) || (a != null && b != null && Math.abs(a - b) < 1e-6)

const parse = (text: string): number | null => {
  const n = Number(text.replace(',', '.'))
  return text.trim() === '' || !Number.isFinite(n) ? null : n
}

/**
 * A number input that keeps whatever the user is typing (e.g. "24." or "") while
 * reporting parsed values upward, and re-syncs only when the value changes from outside
 * (a preset, a unit switch, a shared link).
 */
export function NumberField({
  label,
  value,
  onChange,
  unit,
  decimals = 1,
  placeholder,
  description,
  blankZero = false,
  min = 0,
  max,
  id,
  className = '',
}: NumberFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const descId = `${inputId}-desc`
  const [text, setText] = useState(() => format(value, decimals, blankZero))
  // The last value this field reported (or was reset to). A different incoming value means
  // something outside changed it, so the text is replaced; otherwise the user's typing is kept.
  const [syncedValue, setSyncedValue] = useState(value)
  if (value !== syncedValue) {
    setSyncedValue(value)
    if (!sameValue(value, syncedValue)) setText(format(value, decimals, blankZero))
  }

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="any"
          value={text}
          placeholder={placeholder}
          aria-describedby={description ? descId : undefined}
          onChange={(e) => {
            const raw = e.target.value
            const n = parse(raw)
            const clamped = n == null ? null : Math.max(min, max != null ? Math.min(max, n) : n)
            setText(clamped !== n ? format(clamped, decimals, blankZero) : raw)
            setSyncedValue(clamped)
            onChange(clamped)
          }}
          className={`field ${unit ? 'pr-12' : ''}`}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
            {unit}
          </span>
        )}
      </div>
      {description && (
        <p id={descId} className="mt-1.5 text-sm text-muted">
          {description}
        </p>
      )}
    </div>
  )
}
