import { describe, expect, it } from 'vitest'
import type { TankMetrics } from './calculations'
import { calculateMetrics } from './calculations'
import {
  buildWarnings,
  canEat,
  checkFiltration,
  checkFinNipping,
  checkGroupSizes,
  checkInvertebrates,
  checkPredation,
  checkStocking,
  checkTankLength,
  checkTankVolume,
  checkTemperament,
  checkWaterParameters,
  resolveStock,
  sharedRange,
  speciesNotes,
  type Stocked,
} from './compatibility'
import { lookupFrom, makeSetup, makeSpecies } from '../test/makeSpecies'
import type { Species } from '../types'

const one = (species: Species, quantity = 1): Stocked => ({ species, quantity })
const ids = (warnings: { id: string }[]) => warnings.map((w) => w.id)

const metrics = (overrides: Partial<TankMetrics>): TankMetrics => ({
  volumeL: 100,
  bioload: 10,
  capacity: 22,
  stockingPercent: 45,
  flowLph: 600,
  flowAssumed: false,
  recommendedFlowLph: 570,
  filtrationPercent: 105,
  ...overrides,
})

describe('resolveStock', () => {
  it('drops unknown species and zero quantities', () => {
    const a = makeSpecies({ id: 'a' })
    const result = resolveStock(
      {
        stock: [
          { speciesId: 'a', quantity: 2 },
          { speciesId: 'ghost', quantity: 3 },
          { speciesId: 'a', quantity: 0 },
        ],
      },
      lookupFrom([a]),
    )
    expect(result).toEqual([{ species: a, quantity: 2 }])
  })
})

describe('checkStocking', () => {
  it('is quiet when comfortably stocked or empty', () => {
    expect(checkStocking(60)).toEqual([])
    expect(checkStocking(null)).toEqual([])
  })

  it('gives a heads-up when nearly full', () => {
    const [w] = checkStocking(92)
    expect(w.severity).toBe('heads-up')
  })

  it('flags overstocking as a problem with advice', () => {
    const [w] = checkStocking(130)
    expect(w).toMatchObject({ id: 'overstocked', severity: 'problem' })
    expect(w.message).toContain('130%')
    expect(w.message).toMatch(/remove some fish|bigger tank/)
  })
})

describe('checkFiltration', () => {
  it('is quiet with no fish or enough flow', () => {
    expect(checkFiltration(metrics({ filtrationPercent: 50 }), false, 'metric')).toEqual([])
    expect(checkFiltration(metrics({}), true, 'metric')).toEqual([])
  })

  it('asks for a filter when there is no flow', () => {
    expect(ids(checkFiltration(metrics({ flowLph: 0, filtrationPercent: 0 }), true, 'metric'))).toEqual([
      'no-filter',
    ])
  })

  it('flags a weak filter as a problem and a borderline one as a heads-up', () => {
    expect(checkFiltration(metrics({ filtrationPercent: 60 }), true, 'metric')[0]).toMatchObject({
      id: 'filter-weak',
      severity: 'problem',
    })
    expect(checkFiltration(metrics({ filtrationPercent: 92 }), true, 'metric')[0]).toMatchObject({
      id: 'filter-borderline',
      severity: 'heads-up',
    })
  })

  it('only gives a heads-up, asking for the real figure, when the flow is assumed', () => {
    expect(checkFiltration(metrics({ flowAssumed: true, filtrationPercent: 60 }), true, 'metric')).toEqual([
      expect.objectContaining({ id: 'filter-assumed', severity: 'heads-up' }),
    ])
    expect(checkFiltration(metrics({ flowAssumed: true }), true, 'metric')).toEqual([])
  })

  it('uses the selected units in the message', () => {
    const [w] = checkFiltration(metrics({ filtrationPercent: 60 }), true, 'imperial')
    expect(w.message).toContain('GPH')
  })
})

describe('checkGroupSizes', () => {
  const schooler = makeSpecies({ id: 'schooler', commonName: 'Schooler', minGroupSize: 6 })

  it('flags species below their minimum group size and says how many to add', () => {
    const [w] = checkGroupSizes([one(schooler, 4)])
    expect(w.severity).toBe('problem')
    expect(w.message).toContain('add 2 more')
  })

  it('is quiet at or above the minimum', () => {
    expect(checkGroupSizes([one(schooler, 6)])).toEqual([])
    expect(checkGroupSizes([one(makeSpecies({ id: 'solo' }))])).toEqual([])
  })
})

describe('checkTankVolume', () => {
  const big = makeSpecies({ id: 'big', minTankLitres: 200 })

  it('flags species that need more water', () => {
    expect(ids(checkTankVolume([one(big)], 100, 'metric'))).toEqual(['volume-big'])
  })

  it('is quiet when the tank is big enough or has no volume yet', () => {
    expect(checkTankVolume([one(big)], 200, 'metric')).toEqual([])
    expect(checkTankVolume([one(big)], 0, 'metric')).toEqual([])
  })
})

describe('checkTankLength', () => {
  const long = makeSpecies({ id: 'long', minTankLengthCm: 120 })

  it('flags species that need a longer tank', () => {
    const [w] = checkTankLength([one(long)], 90, 'metric')
    expect(w.id).toBe('length-long')
    expect(w.message).toContain('120 cm')
  })

  it('is quiet when long enough', () => {
    expect(checkTankLength([one(long)], 120, 'metric')).toEqual([])
  })
})

describe('checkTemperament', () => {
  const bully = makeSpecies({ id: 'bully', temperament: 'aggressive' })
  const calm = makeSpecies({ id: 'calm' })
  const feisty = makeSpecies({ id: 'feisty', temperament: 'semi-aggressive' })
  const snail = makeSpecies({ id: 'snail', invertebrate: true, category: 'snail' })

  it('flags aggressive fish kept with peaceful fish', () => {
    expect(ids(checkTemperament([one(bully), one(calm)]))).toEqual(['temperament-bully'])
  })

  it('ignores aggressive fish kept only with semi-aggressive fish or invertebrates', () => {
    expect(checkTemperament([one(bully), one(feisty)])).toEqual([])
    expect(checkTemperament([one(bully), one(snail)])).toEqual([])
  })
})

describe('checkFinNipping', () => {
  const nipper = makeSpecies({ id: 'nipper', finNipper: true })
  const flowing = makeSpecies({ id: 'flowing', longFinned: true })

  it('flags fin nippers with long-finned fish', () => {
    expect(ids(checkFinNipping([one(nipper), one(flowing)]))).toEqual(['fin-nip-nipper'])
  })

  it('is quiet without long-finned tankmates', () => {
    expect(checkFinNipping([one(nipper), one(makeSpecies({ id: 'plain' }))])).toEqual([])
  })

  it('does not flag a species against itself', () => {
    const both = makeSpecies({ id: 'both', finNipper: true, longFinned: true })
    expect(checkFinNipping([one(both, 6)])).toEqual([])
  })
})

describe('checkPredation', () => {
  const predator = makeSpecies({ id: 'predator', adultSizeCm: 30, predatory: true })
  const tiny = makeSpecies({ id: 'tiny', adultSizeCm: 4 })
  const medium = makeSpecies({ id: 'medium', adultSizeCm: 15 })

  it('flags small fish kept with a predator', () => {
    expect(canEat(predator, tiny)).toBe(true)
    expect(ids(checkPredation([one(predator), one(tiny), one(medium)]))).toEqual(['predation-predator'])
  })

  it('ignores fish too large to swallow and non-predatory big fish', () => {
    expect(canEat(predator, medium)).toBe(false)
    const gentleGiant = makeSpecies({ id: 'giant', adultSizeCm: 30 })
    expect(checkPredation([one(gentleGiant), one(tiny)])).toEqual([])
  })

  it('respects a custom size ratio', () => {
    expect(checkPredation([one(predator), one(medium)], 0.6)).toHaveLength(1)
  })

  it('leaves invertebrate prey to the invertebrate check', () => {
    const shrimp = makeSpecies({ id: 'shrimp', adultSizeCm: 2, invertebrate: true, category: 'shrimp' })
    expect(checkPredation([one(predator), one(shrimp)])).toEqual([])
  })
})

describe('checkInvertebrates', () => {
  const shrimp = makeSpecies({ id: 'shrimp', adultSizeCm: 2.5, invertebrate: true, category: 'shrimp' })
  const snail = makeSpecies({ id: 'snail', adultSizeCm: 2.5, invertebrate: true, category: 'snail' })
  const tinyFish = makeSpecies({ id: 'tiny', adultSizeCm: 2.5 })

  it('flags predators as a problem', () => {
    const hunter = makeSpecies({ id: 'hunter', adultSizeCm: 6, predatory: true })
    expect(checkInvertebrates([one(hunter), one(shrimp)])[0]).toMatchObject({
      id: 'invert-eaten-shrimp',
      severity: 'problem',
    })
  })

  it('gives a heads-up for larger or feisty fish', () => {
    const gourami = makeSpecies({ id: 'gourami', adultSizeCm: 10 })
    const feisty = makeSpecies({ id: 'feisty', adultSizeCm: 4, temperament: 'semi-aggressive' })
    const warnings = checkInvertebrates([one(gourami), one(feisty), one(shrimp)])
    expect(warnings).toHaveLength(1)
    expect(warnings[0].severity).toBe('heads-up')
    expect(warnings[0].message).toContain('gourami and feisty')
  })

  it('is quiet with tiny peaceful fish, and ignores snails', () => {
    expect(checkInvertebrates([one(tinyFish), one(shrimp)])).toEqual([])
    const gourami = makeSpecies({ id: 'gourami', adultSizeCm: 10 })
    expect(checkInvertebrates([one(gourami), one(snail)])).toEqual([])
  })
})

describe('water parameters', () => {
  const warm = makeSpecies({ id: 'warm', commonName: 'Warm', tempMinC: 26, tempMaxC: 30, phMin: 5, phMax: 7 })
  const cool = makeSpecies({ id: 'cool', commonName: 'Cool', tempMinC: 18, tempMaxC: 24, phMin: 7.5, phMax: 8.5 })
  const middle = makeSpecies({ id: 'middle', tempMinC: 22, tempMaxC: 28, phMin: 6, phMax: 7.5 })

  it('finds the overlap that suits everyone', () => {
    expect(sharedRange([one(warm), one(middle)], 'temp')).toEqual({ min: 26, max: 28 })
    expect(sharedRange([one(warm), one(middle)], 'ph')).toEqual({ min: 6, max: 7 })
    expect(sharedRange([], 'temp')).toBeNull()
  })

  it('returns null and warns when there is no overlap', () => {
    expect(sharedRange([one(warm), one(cool)], 'temp')).toBeNull()
    const warnings = checkWaterParameters([one(warm), one(cool)], 'metric')
    expect(ids(warnings)).toEqual(['temp-conflict', 'ph-conflict'])
    expect(warnings[0].message).toContain('Warm needs at least 26 °C')
    expect(warnings[0].message).toContain('Cool needs 24 °C or cooler')
  })

  it('is quiet when ranges overlap', () => {
    expect(checkWaterParameters([one(warm), one(middle)], 'metric')).toEqual([])
  })
})

describe('speciesNotes', () => {
  it('turns each note into a heads-up', () => {
    const jumper = makeSpecies({ id: 'jumper', commonName: 'Jumper', notes: ['Jumps, so keep a tight lid on the tank.'] })
    const [w] = speciesNotes([one(jumper)])
    expect(w).toMatchObject({ severity: 'heads-up', message: 'Jumper: Jumps, so keep a tight lid on the tank.' })
  })
})

describe('buildWarnings', () => {
  it('returns nothing for an empty tank', () => {
    const setup = makeSetup()
    expect(buildWarnings(setup, calculateMetrics(setup, () => undefined), () => undefined)).toEqual([])
  })

  it('lists problems before heads-ups', () => {
    const noted = makeSpecies({ id: 'noted', notes: ['Likes plants.'], minGroupSize: 6 })
    const lookup = lookupFrom([noted])
    const setup = makeSetup({ stock: [{ speciesId: 'noted', quantity: 1 }] })
    const warnings = buildWarnings(setup, calculateMetrics(setup, lookup), lookup)
    expect(warnings.map((w) => w.severity)).toEqual(['problem', 'heads-up'])
  })
})
