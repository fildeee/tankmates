import { useId } from 'react'
import type { TankSetup, UnitSystem } from '../types'
import { calculatedVolumeL, waterVolumeL } from '../lib/calculations'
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
import { Segmented, type SegmentOption } from './Segmented'

interface TankFormProps {
  setup: TankSetup
  onChange: (update: (prev: TankSetup) => TankSetup) => void
}

const DIMENSIONS = [
  { key: 'lengthCm', label: 'Length' },
  { key: 'widthCm', label: 'Width' },
  { key: 'heightCm', label: 'Height' },
] as const

const UNIT_OPTIONS: SegmentOption<UnitSystem>[] = [
  { value: 'metric', label: 'Metric', hint: 'cm, litres' },
  { value: 'imperial', label: 'Imperial', hint: 'inches, US gallons' },
]

export function TankForm({ setup, onChange }: TankFormProps) {
  const headingId = useId()
  const { units } = setup
  const labels = unitLabels(units)
  const decimals = units === 'metric' ? 0 : 1
  const calculated = calculatedVolumeL(setup)
  // Plants take some of the box volume unless the user entered their own water volume.
  const afterPlants = setup.waterVolumeOverrideL == null && setup.plants !== 'none' ? waterVolumeL(setup) : null
  const otherUnits: UnitSystem = units === 'metric' ? 'imperial' : 'metric'

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="font-semibold">
          Tank size
        </h2>
        <Segmented
          label="Units"
          options={UNIT_OPTIONS}
          value={units}
          onChange={(u) => onChange((prev) => ({ ...prev, units: u }))}
        />
      </div>

      <fieldset>
        <legend className="sr-only">Tank dimensions in {labels.length === 'cm' ? 'centimetres' : 'inches'}</legend>
        <div className="grid grid-cols-3 gap-3">
          {DIMENSIONS.map(({ key, label }) => (
            <NumberField
              key={key}
              label={label}
              unit={labels.length}
              decimals={decimals}
              blankZero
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
        {afterPlants != null && calculated > 0 && (
          <>
            {' '}· about <strong className="font-semibold text-ink">{formatVolume(afterPlants, units)}</strong> after plants
          </>
        )}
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
