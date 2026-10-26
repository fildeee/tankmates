import type { Species, TankSetup } from '../types'
import type { SpeciesLookup } from '../lib/calculations'

/** A plain, peaceful 5 cm community fish. Override only what a test cares about. */
export function makeSpecies(overrides: Partial<Species> & { id: string }): Species {
  return {
    commonName: overrides.id,
    scientificName: `Testus ${overrides.id}`,
    aliases: [],
    category: 'other',
    adultSizeCm: 5,
    bodyMassFactor: 1,
    minTankLitres: 40,
    minTankLengthCm: 45,
    tempMinC: 22,
    tempMaxC: 27,
    phMin: 6,
    phMax: 7.5,
    temperament: 'peaceful',
    finNipper: false,
    longFinned: false,
    predatory: false,
    invertebrate: false,
    minGroupSize: 1,
    swimLevel: 'middle',
    notes: [],
    verified: false,
    ...overrides,
  }
}

export function lookupFrom(list: Species[]): SpeciesLookup {
  const map = new Map(list.map((s) => [s.id, s]))
  return (id) => map.get(id)
}

export function makeSetup(overrides: Partial<TankSetup> = {}): TankSetup {
  return {
    units: 'metric',
    lengthCm: 60,
    widthCm: 30,
    heightCm: 36,
    waterVolumeOverrideL: null,
    plants: 'none',
    filtersLph: [400],
    stock: [],
    ...overrides,
  }
}
