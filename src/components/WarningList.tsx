import type { Severity, Warning } from '../types'
import { AlertIcon, InfoIcon } from './icons'

const GROUPS: { severity: Severity; title: string }[] = [
  { severity: 'problem', title: 'Problems' },
  { severity: 'heads-up', title: 'Heads up' },
]

export function WarningList({ warnings }: { warnings: Warning[] }) {
  const problems = warnings.filter((w) => w.severity === 'problem').length
  const headsUps = warnings.length - problems
  return (
    <div className="space-y-4">
      {problems === 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2 text-sm">
          <InfoIcon className="mt-px size-4 shrink-0 text-accent" />
          <span>
            No problems found with this combination.
            {headsUps > 0 && ' Read the heads-ups below before buying.'}
          </span>
        </p>
      )}
      {GROUPS.map(({ severity, title }) => {
        const items = warnings.filter((w) => w.severity === severity)
        if (items.length === 0) return null
        const isProblem = severity === 'problem'
        return (
          <section key={severity} aria-label={`${title} (${items.length})`}>
            <h3 className={`mb-2 flex items-center gap-2 text-sm font-semibold ${isProblem ? 'text-bad' : 'text-ink'}`}>
              {title}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isProblem ? 'bg-bad-soft text-bad' : 'bg-surface-2 text-muted'
                }`}
              >
                {items.length}
              </span>
            </h3>
            <ul className="space-y-2">
              {items.map((w) => (
                <li
                  key={w.id}
                  className={`flex gap-2.5 rounded-xl px-3 py-2 text-sm leading-snug ${
                    isProblem ? 'bg-bad-soft' : 'bg-surface-2'
                  }`}
                >
                  {isProblem ? (
                    <AlertIcon className="mt-px size-4 shrink-0 text-bad" />
                  ) : (
                    <InfoIcon className="mt-px size-4 shrink-0 text-muted" />
                  )}
                  <span>{w.message}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
