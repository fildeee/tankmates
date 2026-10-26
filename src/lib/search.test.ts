import { describe, expect, it } from 'vitest'
import { buildSearchIndex, normalise, searchSpecies } from './search'
import { SPECIES } from '../data'

const index = buildSearchIndex(SPECIES)
const ids = (query: string, limit?: number) => searchSpecies(index, query, limit).map((s) => s.id)

describe('normalise', () => {
  it('lower-cases and strips accents and punctuation', () => {
    expect(normalise("  Endler's  Livebearer ")).toBe('endlers livebearer')
    expect(normalise('Café-au-lait')).toBe('cafe au lait')
  })
})

describe('searchSpecies', () => {
  it('ranks common name prefixes first', () => {
    expect(ids('neon')[0]).toBe('neon-tetra')
  })

  it('matches scientific names', () => {
    expect(ids('Paracheirodon innesi')).toContain('neon-tetra')
    expect(ids('corydoras')).toContain('bronze-cory')
  })

  it('matches aliases', () => {
    expect(ids('siamese fighting')).toContain('betta')
    expect(ids('yellow lab')[0]).toBe('electric-yellow-cichlid')
  })

  it('matches words in any order', () => {
    expect(ids('tetra neon')).toContain('neon-tetra')
  })

  it('returns nothing for an empty query or no match', () => {
    expect(ids('')).toEqual([])
    expect(ids('   ')).toEqual([])
    expect(ids('zzzqqq')).toEqual([])
  })

  it('respects the result limit', () => {
    expect(ids('a', 5)).toHaveLength(5)
  })

  it('is fast enough for every keystroke', () => {
    const start = performance.now()
    for (const q of ['n', 'ne', 'neo', 'neon', 'neon t', 'cory', 'pleco', 'shrimp']) searchSpecies(index, q)
    expect(performance.now() - start).toBeLessThan(50)
  })
})
