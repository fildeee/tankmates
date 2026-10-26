import { describe, expect, it } from 'vitest'
import { CATEGORIES, type Species } from '../types'
import { SPECIES, getSpecies } from './index'

const CATEGORY_IDS = new Set<string>(CATEGORIES.map((c) => c.id))
const TEMPERAMENTS = new Set(['peaceful', 'semi-aggressive', 'aggressive'])
const SWIM_LEVELS = new Set(['top', 'middle', 'bottom', 'all'])

const REQUIRED: Record<keyof Species, 'string' | 'number' | 'boolean' | 'array'> = {
  id: 'string',
  commonName: 'string',
  scientificName: 'string',
  aliases: 'array',
  category: 'string',
  adultSizeCm: 'number',
  bodyMassFactor: 'number',
  minTankLitres: 'number',
  minTankLengthCm: 'number',
  tempMinC: 'number',
  tempMaxC: 'number',
  phMin: 'number',
  phMax: 'number',
  temperament: 'string',
  finNipper: 'boolean',
  longFinned: 'boolean',
  predatory: 'boolean',
  invertebrate: 'boolean',
  minGroupSize: 'number',
  swimLevel: 'string',
  notes: 'array',
  verified: 'boolean',
}

const typeOf = (v: unknown) => (Array.isArray(v) ? 'array' : typeof v)

describe('species data', () => {
  it('has at least 300 species', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(300)
  })

  it.each(SPECIES.map((s) => [s.id, s] as const))('%s is valid', (_, s) => {
    const record = s as unknown as Record<string, unknown>
    for (const [field, type] of Object.entries(REQUIRED)) {
      expect(typeOf(record[field]), `${s.id}.${field}`).toBe(type)
    }
    expect(Object.keys(record).sort()).toEqual(Object.keys(REQUIRED).sort())

    expect(s.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(s.commonName.trim()).not.toBe('')
    expect(s.scientificName.trim()).not.toBe('')
    expect(CATEGORY_IDS.has(s.category), `category ${s.category}`).toBe(true)
    expect(TEMPERAMENTS.has(s.temperament)).toBe(true)
    expect(SWIM_LEVELS.has(s.swimLevel)).toBe(true)

    expect(s.adultSizeCm).toBeGreaterThan(0)
    expect(s.adultSizeCm).toBeLessThanOrEqual(150)
    expect(s.bodyMassFactor).toBeGreaterThan(0)
    expect(s.bodyMassFactor).toBeLessThanOrEqual(4)
    expect(s.minTankLitres).toBeGreaterThan(0)
    expect(s.minTankLengthCm).toBeGreaterThan(0)
    expect(s.tempMinC).toBeLessThan(s.tempMaxC)
    expect(s.tempMinC).toBeGreaterThanOrEqual(4)
    expect(s.tempMaxC).toBeLessThanOrEqual(35)
    expect(s.phMin).toBeLessThan(s.phMax)
    expect(s.phMin).toBeGreaterThanOrEqual(4)
    expect(s.phMax).toBeLessThanOrEqual(9.5)
    expect(Number.isInteger(s.minGroupSize)).toBe(true)
    expect(s.minGroupSize).toBeGreaterThanOrEqual(1)

    expect(s.aliases.every((a) => typeof a === 'string' && a.trim() !== '')).toBe(true)
    expect(s.notes.every((n) => typeof n === 'string' && /[.!?]$/.test(n))).toBe(true)
    expect(s.verified).toBe(false)
  })

  it('has unique ids', () => {
    const ids = SPECIES.map((s) => s.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('has unique scientific names', () => {
    const names = SPECIES.map((s) => s.scientificName.toLowerCase())
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })

  it('has unique common names', () => {
    const names = SPECIES.map((s) => s.commonName.toLowerCase())
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })

  it('marks invertebrate categories as invertebrates', () => {
    for (const s of SPECIES) {
      if (['shrimp', 'snail', 'invertebrate'].includes(s.category)) expect(s.invertebrate, s.id).toBe(true)
    }
  })

  it('looks species up by id', () => {
    expect(getSpecies(SPECIES[0].id)).toBe(SPECIES[0])
    expect(getSpecies('not-a-fish')).toBeUndefined()
  })
})
