import type { Warning } from '../types'
import { filtrationLevel, stockingLevel, type Level, type TankMetrics } from '../lib/calculations'

const TEXT: Record<Level, string> = { good: 'text-good', caution: 'text-caution', bad: 'text-bad' }

interface SummaryStripProps {
  metrics: TankMetrics
  warnings: Warning[]
  onOpen: () => void
}

/** Compact live results shown above the tabs on small screens, so edits give instant feedback. */
export function SummaryStrip({ metrics, warnings, onOpen }: SummaryStripProps) {
  const stocking = metrics.stockingPercent ?? 0
  const filtration = metrics.filtrationPercent ?? 0
  const problems = warnings.filter((w) => w.severity === 'problem').length
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Stocking ${Math.round(stocking)}%, filtration ${Math.round(filtration)}%, ${problems} problem${problems === 1 ? '' : 's'}. Show results.`}
      className="card flex shrink-0 items-center justify-between gap-2 px-4 py-2.5 text-sm"
    >
      <span>
        <span className="text-muted">Stocking </span>
        <strong className={`tabular-nums ${TEXT[stockingLevel(stocking)]}`}>{Math.round(stocking)}%</strong>
      </span>
      <span>
        <span className="text-muted">Filter </span>
        <strong className={`tabular-nums ${TEXT[filtrationLevel(filtration)]}`}>{Math.round(filtration)}%</strong>
      </span>
      <span className={problems > 0 ? 'font-semibold text-bad' : 'text-muted'}>
        {problems} problem{problems === 1 ? '' : 's'}
      </span>
    </button>
  )
}
