import type { Species } from '../types'

/** Lower-case, strip accents and punctuation so "Endler's" matches "endlers". */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export interface SearchEntry {
  species: Species
  name: string
  scientific: string
  aliases: string[]
  /** Everything joined, for multi-word queries. */
  haystack: string
}

/** Precompute normalised text once so each keystroke only does cheap string checks. */
export function buildSearchIndex(list: readonly Species[]): SearchEntry[] {
  return list.map((species) => {
    const name = normalise(species.commonName)
    const scientific = normalise(species.scientificName)
    const aliases = species.aliases.map(normalise)
    return { species, name, scientific, aliases, haystack: [name, scientific, ...aliases].join(' ') }
  })
}

const startsWord = (text: string, q: string) => text.startsWith(q) || text.includes(` ${q}`)

function score(entry: SearchEntry, q: string): number {
  if (entry.name === q) return 100
  if (entry.name.startsWith(q)) return 90
  if (entry.aliases.some((a) => a === q)) return 85
  if (startsWord(entry.name, q)) return 75
  if (entry.aliases.some((a) => a.startsWith(q))) return 70
  if (entry.scientific.startsWith(q)) return 65
  if (entry.aliases.some((a) => startsWord(a, q))) return 60
  if (startsWord(entry.scientific, q)) return 55
  if (entry.name.includes(q)) return 40
  if (entry.haystack.includes(q)) return 30
  // Multi-word queries match when every word appears somewhere, in any order.
  const words = q.split(' ')
  if (words.length > 1 && words.every((w) => entry.haystack.includes(w))) return 20
  return 0
}

export function searchSpecies(index: SearchEntry[], query: string, limit = 8): Species[] {
  const q = normalise(query)
  if (!q) return []
  return index
    .map((entry) => ({ entry, score: score(entry, q) }))
    .filter((r) => r.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        // Among equal matches, the shorter name is the closer one ("Neon Tetra" before "Neon Blue Goby").
        a.entry.name.length - b.entry.name.length ||
        byName(a.entry.species, b.entry.species),
    )
    .slice(0, limit)
    .map((r) => r.entry.species)
}

const byName = (a: Species, b: Species) => a.commonName.localeCompare(b.commonName)
