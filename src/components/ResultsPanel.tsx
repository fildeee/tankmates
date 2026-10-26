import { useEffect, useId, useState } from 'react'
import type { Range, TankSetup, Warning } from '../types'
import { filtrationLevel, stockingLevel, type Level, type TankMetrics } from '../lib/calculations'
import { buildShareUrl } from '../lib/urlState'
import { formatFlow, formatTemperatureRange, formatVolume, roundTo } from '../lib/units'
import { InfoTip } from './InfoTip'
import { Meter } from './Meter'
import { WarningList } from './WarningList'
import { CheckIcon, LinkIcon, TrashIcon } from './icons'

interface ResultsPanelProps {
  setup: TankSetup
  metrics: TankMetrics
  warnings: Warning[]
  tempRange: Range | null
  phRange: Range | null
  onClear: () => void
}

const STOCKING_STATUS: Record<Level, string> = { good: 'Good', caution: 'Nearly full', bad: 'Overstocked' }
const FILTRATION_STATUS: Record<Level, string> = { good: 'Good', caution: 'Borderline', bad: 'Too weak' }

export function ResultsPanel({ setup, metrics, warnings, tempRange, phRange, onClear }: ResultsPanelProps) {
  const headingId = useId()
  const { units } = setup
  const hasFish = setup.stock.length > 0
  const hasVolume = metrics.volumeL > 0
  const fishCount = setup.stock.reduce((n, e) => n + e.quantity, 0)
  const stockingPct = metrics.stockingPercent ?? 0
  const filtrationPct = metrics.filtrationPercent ?? 0

  return (
    <section className="flex h-full min-h-0 flex-col" aria-labelledby={headingId}>
      <div className="shrink-0 px-4 pt-4 pb-3 sm:px-5">
        <h2 id={headingId} className="font-semibold">
          Results
        </h2>
        <p className="text-sm text-muted" aria-live="polite">
          {hasVolume
            ? `${formatVolume(metrics.volumeL, units)} of water${hasFish ? `, ${fishCount} animal${fishCount === 1 ? '' : 's'}` : ''}`
            : 'Enter your tank size to see results.'}
        </p>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-5">
        {hasVolume && (
          <div className="space-y-4">
            <Meter
              label={
                <span className="inline-flex items-center gap-1">
                  Stocking
                  <InfoTip term="bioload">
                    Bioload is the waste your fish produce. Bigger and heavier-bodied fish add much more than small,
                    slender ones. Stocking compares the total bioload with what your water volume can handle.
                  </InfoTip>
                </span>
              }
              name="Stocking level"
              percent={stockingPct}
              level={stockingLevel(stockingPct)}
              statusText={STOCKING_STATUS[stockingLevel(stockingPct)]}
              caption="Share of the tank's capacity in use"
            />
            <Meter
              label={
                <span className="inline-flex items-center gap-1">
                  Filtration
                  <InfoTip term="filtration capacity">
                    Compares your filter flow with a recommended flow of about five times the tank volume per hour,
                    increased as the tank fills up and reduced for live plants. Higher is better.
                  </InfoTip>
                </span>
              }
              name="Filtration capacity"
              percent={filtrationPct}
              level={filtrationLevel(filtrationPct)}
              statusText={metrics.flowLph > 0 ? FILTRATION_STATUS[filtrationLevel(filtrationPct)] : 'No filter'}
              caption={`${metrics.flowAssumed ? 'Typical ' : ''}${formatFlow(metrics.flowLph, units)} of ${formatFlow(metrics.recommendedFlowLph, units)} recommended`}
            />
          </div>
        )}

        {hasFish ? (
          <>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <RangeTile
                label="Temperature"
                value={tempRange && formatTemperatureRange(tempRange.min, tempRange.max, units)}
              />
              <RangeTile
                label="pH"
                value={
                  phRange &&
                  (phRange.min === phRange.max
                    ? phRange.min.toFixed(1)
                    : `${roundTo(phRange.min, 1)}–${roundTo(phRange.max, 1)}`)
                }
              />
            </div>
            <p className="mt-1.5 text-xs text-muted">Ranges that suit every species in the tank.</p>
            <div className="mt-5">
              <WarningList warnings={warnings} />
            </div>
          </>
        ) : (
          <EmptyState />
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 border-t border-line px-4 py-3 sm:px-5">
        <CopyLinkButton setup={setup} />
        {hasFish && <ClearTankButton onConfirm={onClear} />}
      </div>
    </section>
  )
}

function RangeTile({ label, value }: { label: string; value: string | null }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${value ? 'bg-surface-2' : 'bg-bad-soft'}`}>
      <div className="text-xs text-muted">{label}</div>
      <div className={`font-semibold tabular-nums ${value ? '' : 'text-bad'}`}>{value ?? 'No overlap'}</div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-line px-4 py-8 text-center">
      <svg viewBox="0 0 120 64" className="mb-3 h-16 w-32 text-accent" aria-hidden="true">
        <path d="M4 52c12 6 24 6 36 0s24-6 36 0 28 6 40 0" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        <path d="M44 28c5-9 13-14 23-14 8 0 14 5 17 14-3 8-9 14-17 14-10 0-18-5-23-14z" fill="currentColor" fillOpacity=".85" />
        <path d="M46 28 32 18v20z" fill="currentColor" fillOpacity=".85" />
        <circle cx="75" cy="25" r="2.5" className="fill-surface" />
        <circle cx="92" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="100" cy="5" r="2" fill="currentColor" />
      </svg>
      <p className="font-semibold">Your tank is empty</p>
      <p className="mt-1 max-w-xs text-sm text-muted">
        Add fish in the Fish tab to see stocking, filtration and compatibility results here as you go.
      </p>
    </div>
  )
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for browsers without the async clipboard API (or without permission).
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

function CopyLinkButton({ setup }: { setup: TankSetup }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const timer = window.setTimeout(() => setStatus('idle'), 2500)
    return () => window.clearTimeout(timer)
  }, [status])

  return (
    <>
      <button
        type="button"
        className="btn-primary"
        onClick={async () => setStatus((await copyText(buildShareUrl(setup, window.location.href))) ? 'copied' : 'failed')}
      >
        {status === 'copied' ? <CheckIcon className="size-4" /> : <LinkIcon className="size-4" />}
        {status === 'copied' ? 'Copied' : 'Copy link'}
      </button>
      <span role="status" aria-live="polite" className={status === 'failed' ? 'self-center text-sm text-bad' : 'sr-only'}>
        {status === 'copied' && 'Link copied to clipboard.'}
        {status === 'failed' && "Couldn't copy. The link is in your address bar."}
      </span>
    </>
  )
}

function ClearTankButton({ onConfirm }: { onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false)
  if (!confirming) {
    return (
      <button type="button" className="btn-secondary" onClick={() => setConfirming(true)}>
        <TrashIcon className="size-4" /> Clear tank
      </button>
    )
  }
  return (
    <div role="group" aria-label="Confirm clearing the tank" className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-bad-soft p-2.5">
      <span className="flex-1 basis-40 text-sm font-medium">Remove all fish? Tank and filter settings stay.</span>
      <button
        type="button"
        className="btn bg-bad text-on-bad hover:opacity-90"
        onClick={() => {
          onConfirm()
          setConfirming(false)
        }}
      >
        Yes, clear
      </button>
      <button type="button" className="btn-secondary" autoFocus onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </div>
  )
}
