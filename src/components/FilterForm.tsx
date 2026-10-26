import { useId } from 'react'
import type { TankSetup } from '../types'
import { filterFlowsLph, totalFlowLph, typicalFilterLph, waterVolumeL } from '../lib/calculations'
import { MAX_FILTERS, MAX_FILTER_LPH, TYPICAL_FILTER_TURNOVER_PER_HOUR } from '../lib/constants'
import { flowFromDisplay, flowToDisplay, formatFlow, unitLabels } from '../lib/units'
import { NumberField } from './NumberField'
import { InfoTip } from './InfoTip'
import { CloseIcon, PlusIcon } from './icons'

interface FilterFormProps {
  setup: TankSetup
  onChange: (update: (prev: TankSetup) => TankSetup) => void
}

export function FilterForm({ setup, onChange }: FilterFormProps) {
  const headingId = useId()
  const { units, filtersLph } = setup
  const flowUnit = unitLabels(units).flow
  const volume = waterVolumeL(setup)
  const typical = typicalFilterLph(volume)
  const total = totalFlowLph(filterFlowsLph(setup))
  const turnover = volume > 0 ? total / volume : 0

  const update = (index: number, lph: number | null) =>
    onChange((prev) => ({ ...prev, filtersLph: prev.filtersLph.map((f, i) => (i === index ? lph : f)) }))

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 flex items-center gap-1 font-semibold">
        Filter
        <InfoTip term={units === 'metric' ? 'L/h' : 'GPH'}>
          {`${units === 'metric' ? 'Litres' : 'Gallons'} per hour: how much water the filter pumps each hour. It is printed on the box or the pump. If you are not sure, keep the typical value of about ${TYPICAL_FILTER_TURNOVER_PER_HOUR}× the tank volume.`}
        </InfoTip>
      </h2>

      <ul className="space-y-3">
        {filtersLph.map((flow, i) => (
          <li key={i}>
            <div className="flex items-end gap-2">
              <NumberField
                className="flex-1"
                label={
                  <>
                    {filtersLph.length > 1 ? `Filter ${i + 1} flow rate` : 'Flow rate'}
                    {flow == null && <span className="ml-1.5 font-normal text-muted">(typical, estimated)</span>}
                  </>
                }
                unit={flowUnit}
                decimals={0}
                blankZero
                max={flowToDisplay(MAX_FILTER_LPH, units)}
                placeholder={typical > 0 ? `e.g. ${Math.round(flowToDisplay(typical, units))}` : undefined}
                value={flowToDisplay(flow ?? typical, units)}
                onChange={(v) => update(i, flowFromDisplay(v ?? 0, units))}
              />
              {filtersLph.length > 1 && (
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Remove filter ${i + 1}`}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, filtersLph: prev.filtersLph.filter((_, j) => j !== i) }))
                  }
                >
                  <CloseIcon />
                </button>
              )}
            </div>
            {flow == null ? (
              <p className="mt-1.5 text-sm text-muted">
                A typical flow for this tank size. Replace it with your filter's rating if you know it.
              </p>
            ) : (
              i === 0 && (
                <button
                  type="button"
                  className="mt-1 text-sm font-medium text-accent hover:text-accent-strong"
                  onClick={() => update(i, null)}
                >
                  Not sure? Use the typical value
                </button>
              )
            )}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className="btn-secondary"
          disabled={filtersLph.length >= MAX_FILTERS}
          onClick={() => onChange((prev) => ({ ...prev, filtersLph: [...prev.filtersLph, 0] }))}
        >
          <PlusIcon className="size-4" /> Add another filter
        </button>
        {total > 0 && (
          <p className="text-sm text-muted">
            Total <strong className="font-semibold text-ink">{formatFlow(total, units)}</strong>
            {turnover > 0 && <> · {turnover.toFixed(1)}× per hour</>}
          </p>
        )}
      </div>
    </section>
  )
}
