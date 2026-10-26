import { useId } from 'react'
import type { PlantLevel, TankSetup } from '../types'
import { PLANT_FILTRATION_FACTOR, PLANT_VOLUME_DISPLACEMENT } from '../lib/constants'
import { InfoTip } from './InfoTip'
import { Segmented, type SegmentOption } from './Segmented'

interface PlantFormProps {
  setup: TankSetup
  onChange: (update: (prev: TankSetup) => TankSetup) => void
}

const OPTIONS: SegmentOption<PlantLevel>[] = [
  { value: 'none', label: 'None', hint: 'No live plants (artificial plants count as none)' },
  { value: 'low', label: 'Low', hint: 'A few plants or slow growers like anubias and java fern' },
  { value: 'moderate', label: 'Moderate', hint: 'Plants cover a good part of the tank' },
  { value: 'heavy', label: 'Heavy', hint: 'Densely planted, fast-growing stems or floating plants' },
]

const DESCRIPTION: Record<PlantLevel, string> = {
  none: 'No live plants. Artificial plants count as none.',
  low: 'A few plants or slow growers like anubias and java fern.',
  moderate: 'Live plants cover a good part of the tank.',
  heavy: 'Densely planted with fast-growing stems or floating plants.',
}

export function PlantForm({ setup, onChange }: PlantFormProps) {
  const headingId = useId()
  const reduction = Math.round((1 - PLANT_FILTRATION_FACTOR[setup.plants]) * 100)
  const displaced = Math.round(PLANT_VOLUME_DISPLACEMENT[setup.plants] * 100)
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 flex items-center gap-1 font-semibold">
        Plants
        <InfoTip term="plant level">
          Live plants take up ammonia and nitrate from fish waste, doing part of the filter's job, so a more heavily
          planted tank needs less filter flow. Plants and the deeper substrate they grow in also take up some of the
          tank, leaving a little less water.
        </InfoTip>
      </h2>
      <Segmented
        label="How heavily planted is the tank?"
        options={OPTIONS}
        value={setup.plants}
        onChange={(plants) => onChange((prev) => ({ ...prev, plants }))}
        fill
        describedBy={`${headingId}-desc`}
      />
      <p id={`${headingId}-desc`} className="mt-1.5 text-sm text-muted">
        {DESCRIPTION[setup.plants]}
        {reduction > 0 && ` Takes about ${displaced}% off the water volume and lowers the recommended filter flow by ${reduction}%.`}
      </p>
    </section>
  )
}
