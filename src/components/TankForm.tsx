import { useId } from 'react'
import type { TankSetup, UnitSystem } from '../types'
import { TANK_PRESETS } from '../data/tankPresets'
import { calculatedVolumeL } from '../lib/calculations'
import { MAX_DIMENSION_CM, MAX_VOLUME_L } from '../lib/constants'
import {
  formatVolume,
  lengthFromDisplay,
  lengthToDisplay,
  unitLabels,
  volumeFromDisplay,
  volumeToDisplay,
} from '../lib/units'
import { NumberField } from './NumberField'
import { InfoTip } from './InfoTip'

interface TankFormProps {
  setup: TankSetup
  onChange: (update: (prev: TankSetup) => TankSetup) => void
}

const DIMENSIONS = [
  { key: 'lengthCm', label: 'Length' },
  { key: 'widthCm', label: 'Width' },
  { key: 'heightCm', label: 'Height' },
] as const

export function TankForm({ setup, onChange }: TankFormProps) {
  const headingId = useId()
  const { units } = setup
  const labels = unitLabels(units)
  const decimals = units === 'metric' ? 0 : 1
  const calculated = calculatedVolumeL(setup)
  const otherUnits: UnitSystem = units === 'metric' ? 'imperial' : 'metric'
  // Show the user's own system first in the preset list.
  const presetGroups: UnitSystem[] = units === 'metric' ? ['metric', 'imperial'] : ['imperial', 'metric']

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="font-semibold">
          Tank size
        </h2>
        <UnitToggle units={units} onChange={(u) => onChange((prev) => ({ ...prev, units: u }))} />
      </div>

      <label htmlFor={`${headingId}-preset`} className="mb-1.5 block text-sm font-medium">
        Common sizes
      </label>
      <select
        id={`${headingId}-preset`}
        className="field mb-3"
        value=""
        onChange={(e) => {
          const preset = TANK_PRESETS.find((p) => p.id === e.target.value)
          if (!preset) return
          onChange((prev) => ({
            ...prev,
            lengthCm: preset.lengthCm,
            widthCm: preset.widthCm,
            heightCm: preset.heightCm,
            waterVolumeOverrideL: null,
          }))
        }}
      >
        <option value="">Choose a common tank size…</option>
        {presetGroups.map((system) => (
          <optgroup key={system} label={system === 'metric' ? 'Metric' : 'US gallons'}>
            {TANK_PRESETS.filter((p) => p.system === system).map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <fieldset>
        <legend className="sr-only">Tank dimensions in {labels.length === 'cm' ? 'centimetres' : 'inches'}</legend>
        <div className="grid grid-cols-3 gap-3">
          {DIMENSIONS.map(({ key, label }) => (
            <NumberField
              key={key}
              label={label}
              unit={labels.length}
              decimals={decimals}
              max={lengthToDisplay(MAX_DIMENSION_CM, units)}
              value={lengthToDisplay(setup[key], units)}
              onChange={(v) => onChange((prev) => ({ ...prev, [key]: lengthFromDisplay(v ?? 0, units) }))}
            />
          ))}
        </div>
      </fieldset>

      <p className="mt-2 text-sm text-muted" aria-live="polite">
        Calculated volume:{' '}
        <strong className="font-semibold text-ink">{formatVolume(calculated, units)}</strong>{' '}
        <span>({formatVolume(calculated, otherUnits)})</span>
      </p>

      <NumberField
        className="mt-3"
        label={
          <span className="inline-flex items-center gap-1">
            Actual water volume <span className="font-normal text-muted">(optional)</span>
            <InfoTip term="actual water volume">
              Tanks are never filled to the brim. Substrate, decor and the gap below the lid usually take
              10–20% of the box volume. Enter the real figure if you know it.
            </InfoTip>
          </span>
        }
        unit={labels.volume}
        decimals={units === 'metric' ? 0 : 1}
        max={volumeToDisplay(MAX_VOLUME_L, units)}
        placeholder={calculated > 0 ? `About ${Math.round(volumeToDisplay(calculated * 0.85, units))}` : undefined}
        value={setup.waterVolumeOverrideL == null ? null : volumeToDisplay(setup.waterVolumeOverrideL, units)}
        onChange={(v) =>
          onChange((prev) => ({
            ...prev,
            waterVolumeOverrideL: v != null && v > 0 ? volumeFromDisplay(v, units) : null,
          }))
        }
      />
    </section>
  )
}

function UnitToggle({ units, onChange }: { units: UnitSystem; onChange: (u: UnitSystem) => void }) {
  const options: { value: UnitSystem; label: string; hint: string }[] = [
    { value: 'metric', label: 'Metric', hint: 'cm, litres' },
    { value: 'imperial', label: 'Imperial', hint: 'inches, US gallons' },
  ]
  return (
    <div role="radiogroup" aria-label="Units" className="inline-flex rounded-lg bg-surface-2 p-1">
      {options.map((o) => {
        const checked = units === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            title={o.hint}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.preventDefault()
                const next = o.value === 'metric' ? 'imperial' : 'metric'
                onChange(next)
                const sibling = e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
                  `[data-unit="${next}"]`,
                )
                sibling?.focus()
              }
            }}
            data-unit={o.value}
            tabIndex={checked ? 0 : -1}
            className={`min-h-8 rounded-md px-3 text-sm font-medium transition-colors ${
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
