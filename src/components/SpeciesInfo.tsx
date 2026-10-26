import type { Species, UnitSystem } from '../types'
import { CATEGORIES } from '../types'
import { formatLength, formatTemperature, formatVolume } from '../lib/units'

const CATEGORY_LABEL = new Map<string, string>(CATEGORIES.map((c) => [c.id, c.label]))

const TEMPERAMENT: Record<Species['temperament'], string> = {
  peaceful: 'Peaceful',
  'semi-aggressive': 'Semi-aggressive',
  aggressive: 'Aggressive',
}

const SWIM: Record<Species['swimLevel'], string> = {
  top: 'Top',
  middle: 'Middle',
  bottom: 'Bottom',
  all: 'All levels',
}

export function SpeciesInfo({ species, units, id }: { species: Species; units: UnitSystem; id: string }) {
  const traits = [
    species.finNipper && 'Fin nipper',
    species.longFinned && 'Long fins',
    species.predatory && 'Eats smaller tankmates',
    species.invertebrate && 'Invertebrate',
  ].filter(Boolean) as string[]

  const facts: [string, string][] = [
    ['Adult size', formatLength(species.adultSizeCm, units)],
    ['Temperature', `${formatTemperature(species.tempMinC, units)} – ${formatTemperature(species.tempMaxC, units)}`],
    ['pH', `${species.phMin} – ${species.phMax}`],
    ['Temperament', TEMPERAMENT[species.temperament]],
    ['Group size', species.minGroupSize > 1 ? `${species.minGroupSize} or more` : 'Fine alone'],
    ['Minimum tank', `${formatVolume(species.minTankLitres, units)}, ${formatLength(species.minTankLengthCm, units)} long`],
    ['Swims at', SWIM[species.swimLevel]],
    ['Category', CATEGORY_LABEL.get(species.category) ?? species.category],
  ]

  return (
    <div id={id} className="mt-3 rounded-xl bg-surface-2 p-3 text-sm sm:p-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 min-[420px]:grid-cols-2">
        {facts.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3 min-[420px]:block">
            <dt className="text-muted">{term}</dt>
            <dd className="text-right font-medium min-[420px]:text-left">{value}</dd>
          </div>
        ))}
      </dl>
      {traits.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Traits">
          {traits.map((t) => (
            <li key={t} className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium">
              {t}
            </li>
          ))}
        </ul>
      )}
      {species.notes.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {species.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {species.aliases.length > 0 && (
        <p className="mt-3 text-muted">Also called: {species.aliases.join(', ')}</p>
      )}
      {!species.verified && (
        <p className="mt-3 text-xs text-muted">This entry has not been checked against reliable sources yet.</p>
      )}
    </div>
  )
}
