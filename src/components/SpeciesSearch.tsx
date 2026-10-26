import { useDeferredValue, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { CATEGORIES, type Species } from '../types'
import { SPECIES } from '../data'
import { buildSearchIndex, searchSpecies } from '../lib/search'
import { SearchIcon } from './icons'

// Built once for the whole app: normalising 300+ names on every keystroke would be wasteful.
const INDEX = buildSearchIndex(SPECIES)
const CATEGORY_LABEL = new Map<string, string>(CATEGORIES.map((c) => [c.id, c.label]))

interface SpeciesSearchProps {
  stockedIds: Set<string>
  onAdd: (species: Species) => void
}

export function SpeciesSearch({ stockedIds, onAdd }: SpeciesSearchProps) {
  const id = useId()
  const listId = `${id}-list`
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  const deferredQuery = useDeferredValue(query)
  const results = useMemo(() => searchSpecies(INDEX, deferredQuery), [deferredQuery])
  const expanded = open && query.trim() !== ''
  const activeIndex = Math.min(active, Math.max(0, results.length - 1))

  const choose = (species: Species) => {
    onAdd(species)
    setAnnouncement(
      stockedIds.has(species.id) ? `Added one more ${species.commonName}.` : `Added ${species.commonName} to your tank.`,
    )
    setQuery('')
    setActive(0)
    setOpen(false)
    inputRef.current?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setOpen(true)
        setActive(expanded ? Math.min(activeIndex + 1, results.length - 1) : 0)
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive(Math.max(activeIndex - 1, 0))
        break
      case 'Home':
      case 'End':
        if (!expanded) return
        e.preventDefault()
        setActive(e.key === 'Home' ? 0 : results.length - 1)
        break
      case 'Enter':
        if (expanded && results[activeIndex]) {
          e.preventDefault()
          choose(results[activeIndex])
        }
        break
      case 'Escape':
        if (expanded) {
          e.preventDefault()
          setOpen(false)
        } else if (query) {
          setQuery('')
        }
        break
    }
  }

  return (
    <div>
      <div className="relative">
        <label htmlFor={`${id}-input`} className="mb-1.5 block text-sm font-medium">
          Search fish and invertebrates
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="text"
            role="combobox"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-activedescendant={expanded && results.length > 0 ? `${id}-opt-${activeIndex}` : undefined}
            aria-describedby={`${id}-hint`}
            placeholder="e.g. neon tetra, corydoras, Betta splendens"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
            className="field pl-10"
          />
        </div>
        <p id={`${id}-hint`} className="sr-only">
          Type to search by common name, scientific name or alias. Use the up and down arrow keys to choose and
          Enter to add.
        </p>

        {expanded && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Matching species"
            className="absolute inset-x-0 top-full z-30 mt-1 max-h-[min(20rem,55dvh)] overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-lg"
          >
            {results.length === 0 ? (
              <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-muted">
                No species match “{query.trim()}”.
              </li>
            ) : (
              results.map((s, i) => (
                <li
                  key={s.id}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  // Keep focus in the input while clicking an option.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                  onMouseMove={() => i !== activeIndex && setActive(i)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 ${
                    i === activeIndex ? 'bg-accent-soft' : ''
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{s.commonName}</span>
                    <span className="block truncate text-sm text-muted italic">{s.scientificName}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted">
                    <span>{CATEGORY_LABEL.get(s.category)}</span>
                    {stockedIds.has(s.id) && <span className="font-medium text-accent">In tank · add 1</span>}
                  </span>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {expanded ? `${results.length} result${results.length === 1 ? '' : 's'} available.` : ''} {announcement}
      </p>
    </div>
  )
}
