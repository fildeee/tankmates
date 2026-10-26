import { useId, useState } from 'react'
import type { Species, StockEntry, UnitSystem } from '../types'
import { MAX_QUANTITY } from '../lib/constants'
import { SpeciesInfo } from './SpeciesInfo'
import { ChevronIcon, MinusIcon, PlusIcon, TrashIcon } from './icons'

interface StockListProps {
  stock: StockEntry[]
  lookup: (id: string) => Species | undefined
  units: UnitSystem
  onQuantity: (speciesId: string, quantity: number) => void
  onRemove: (speciesId: string) => void
}

export function StockList({ stock, lookup, units, onQuantity, onRemove }: StockListProps) {
  if (stock.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-muted">
        No fish added yet. Search above to start stocking your tank.
      </p>
    )
  }
  return (
    <ul className="divide-y divide-line" aria-label="Fish in your tank">
      {stock.map((entry) => {
        const species = lookup(entry.speciesId)
        return species ? (
          <StockRow
            key={entry.speciesId}
            species={species}
            quantity={entry.quantity}
            units={units}
            onQuantity={(q) => onQuantity(species.id, q)}
            onRemove={() => onRemove(species.id)}
          />
        ) : null
      })}
    </ul>
  )
}

interface StockRowProps {
  species: Species
  quantity: number
  units: UnitSystem
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

function StockRow({ species, quantity, units, onQuantity, onRemove }: StockRowProps) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const name = species.commonName

  const commitDraft = () => {
    if (draft == null) return
    const n = Number(draft)
    if (draft.trim() !== '' && Number.isFinite(n)) onQuantity(n)
    setDraft(null)
  }

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-info` : undefined}
          onClick={() => setExpanded((e) => !e)}
          className="flex min-h-11 min-w-0 flex-1 basis-48 items-center gap-2 rounded-lg text-left"
        >
          <ChevronIcon className={`size-5 shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
          <span className="min-w-0">
            <span className="block font-medium">{name}</span>
            <span className="block truncate text-sm text-muted italic">{species.scientificName}</span>
          </span>
          <span className="sr-only">{expanded ? ', hide details' : ', show details'}</span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <div className="flex items-center rounded-lg border border-line bg-surface-2" role="group" aria-label={`${name} quantity`}>
            <button
              type="button"
              className="btn-icon"
              aria-label={`One fewer ${name}`}
              disabled={quantity <= 1}
              onClick={() => onQuantity(quantity - 1)}
            >
              <MinusIcon />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_QUANTITY}
              aria-label={`Number of ${name}`}
              value={draft ?? String(quantity)}
              onChange={(e) => {
                setDraft(e.target.value)
                const n = Number(e.target.value)
                if (e.target.value.trim() !== '' && Number.isFinite(n) && n >= 1) onQuantity(n)
              }}
              onBlur={commitDraft}
              onKeyDown={(e) => e.key === 'Enter' && commitDraft()}
              className="w-12 bg-transparent py-2 text-center font-semibold tabular-nums"
            />
            <button
              type="button"
              className="btn-icon"
              aria-label={`One more ${name}`}
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => onQuantity(quantity + 1)}
            >
              <PlusIcon />
            </button>
          </div>
          <button type="button" className="btn-icon hover:text-bad" aria-label={`Remove ${name}`} onClick={onRemove}>
            <TrashIcon />
          </button>
        </div>
      </div>
      {expanded && <SpeciesInfo species={species} units={units} id={`${id}-info`} />}
    </li>
  )
}
