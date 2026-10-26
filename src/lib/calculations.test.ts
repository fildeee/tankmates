import { describe, expect, it } from 'vitest'
import {
  calculateMetrics,
  calculatedVolumeL,
  filtrationLevel,
  filtrationPercent,
  recommendedFlowLph,
  speciesBioload,
  stockingLevel,
  stockingPercent,
  surfaceAreaFactor,
  tankCapacity,
  totalBioload,
  totalFlowLph,
  typicalFilterLph,
  filterFlowsLph,
  waterVolumeL,
} from './calculations'
import {
  BASE_TURNOVER_PER_HOUR,
  CAPACITY_UNITS_PER_LITRE,
  PLANT_FILTRATION_FACTOR,
  PLANT_VOLUME_DISPLACEMENT,
  REFERENCE_FISH_LENGTH_CM,
  REFERENCE_TANK_HEIGHT_CM,
  STOCKING_TURNOVER_WEIGHT,
  TYPICAL_FILTER_TURNOVER_PER_HOUR,
  SURFACE_FACTOR_MAX,
  SURFACE_FACTOR_MIN,
} from './constants'
import { lookupFrom, makeSetup, makeSpecies } from '../test/makeSpecies'

const small = makeSpecies({ id: 'small', adultSizeCm: 3 })
const reference = makeSpecies({ id: 'reference', adultSizeCm: REFERENCE_FISH_LENGTH_CM })
const heavy = makeSpecies({ id: 'heavy', adultSizeCm: 15, bodyMassFactor: 2 })
const lookup = lookupFrom([small, reference, heavy])

describe('bioload', () => {
  it('scores the reference fish as exactly one unit', () => {
    expect(speciesBioload(reference)).toBeCloseTo(1)
  })

  it('grows faster than linearly with length', () => {
    const doubled = speciesBioload({ adultSizeCm: REFERENCE_FISH_LENGTH_CM * 2, bodyMassFactor: 1 })
    expect(doubled).toBeGreaterThan(2)
  })

  it('scales linearly with body mass factor', () => {
    expect(speciesBioload({ adultSizeCm: 10, bodyMassFactor: 2 })).toBeCloseTo(
      2 * speciesBioload({ adultSizeCm: 10, bodyMassFactor: 1 }),
    )
  })

  it('sums quantity × per-fish bioload and ignores unknown ids', () => {
    const total = totalBioload(
      [
        { speciesId: 'reference', quantity: 4 },
        { speciesId: 'missing', quantity: 10 },
      ],
      lookup,
    )
    expect(total).toBeCloseTo(4)
  })
})

describe('volume', () => {
  it('uses dimensions when there is no override', () => {
    const setup = makeSetup()
    expect(calculatedVolumeL(setup)).toBeCloseTo(64.8)
    expect(waterVolumeL(setup)).toBeCloseTo(64.8)
  })

  it('prefers a positive override', () => {
    expect(waterVolumeL(makeSetup({ waterVolumeOverrideL: 55 }))).toBe(55)
    expect(waterVolumeL(makeSetup({ waterVolumeOverrideL: 0 }))).toBeCloseTo(64.8)
  })

  it('takes plant displacement off the calculated volume but not an override', () => {
    expect(waterVolumeL(makeSetup({ plants: 'heavy' }))).toBeCloseTo(64.8 * 0.92)
    expect(waterVolumeL(makeSetup({ plants: 'moderate' }))).toBeCloseTo(64.8 * 0.95)
    expect(waterVolumeL(makeSetup({ plants: 'heavy', waterVolumeOverrideL: 55 }))).toBe(55)
  })
})

describe('capacity and stocking', () => {
  it('is neutral at the reference height', () => {
    expect(surfaceAreaFactor(REFERENCE_TANK_HEIGHT_CM)).toBeCloseTo(1)
    expect(tankCapacity(100, REFERENCE_TANK_HEIGHT_CM)).toBeCloseTo(100 * CAPACITY_UNITS_PER_LITRE)
  })

  it('rewards shallow tanks and penalises tall ones, within limits', () => {
    expect(surfaceAreaFactor(30)).toBeGreaterThan(1)
    expect(surfaceAreaFactor(60)).toBeLessThan(1)
    expect(surfaceAreaFactor(1)).toBe(SURFACE_FACTOR_MAX)
    expect(surfaceAreaFactor(500)).toBe(SURFACE_FACTOR_MIN)
    expect(surfaceAreaFactor(0)).toBe(1)
  })

  it('returns zero capacity and null stocking for an empty tank', () => {
    expect(tankCapacity(0, 40)).toBe(0)
    expect(stockingPercent(5, 0)).toBeNull()
  })

  it('computes stocking as bioload over capacity', () => {
    expect(stockingPercent(11, 22)).toBeCloseTo(50)
  })

  it('classifies stocking levels', () => {
    expect(stockingLevel(50)).toBe('good')
    expect(stockingLevel(84.9)).toBe('good')
    expect(stockingLevel(85)).toBe('caution')
    expect(stockingLevel(100)).toBe('caution')
    expect(stockingLevel(100.1)).toBe('bad')
  })
})

describe('filtration', () => {
  it('sums positive filter flows', () => {
    expect(totalFlowLph([300, 200, -50, NaN])).toBe(500)
    expect(totalFlowLph([])).toBe(0)
  })

  it('substitutes a typical filter when the flow is unknown', () => {
    const setup = makeSetup({ waterVolumeOverrideL: 100, filtersLph: [null, 150] })
    expect(typicalFilterLph(100)).toBe(100 * TYPICAL_FILTER_TURNOVER_PER_HOUR)
    expect(filterFlowsLph(setup)).toEqual([100 * TYPICAL_FILTER_TURNOVER_PER_HOUR, 150])
    const m = calculateMetrics(setup, lookup)
    expect(m.flowLph).toBe(100 * TYPICAL_FILTER_TURNOVER_PER_HOUR + 150)
    expect(m.flowAssumed).toBe(true)
    expect(calculateMetrics(makeSetup(), lookup).flowAssumed).toBe(false)
  })

  it('recommends the base turnover for an empty tank', () => {
    expect(recommendedFlowLph(100, 0)).toBeCloseTo(100 * BASE_TURNOVER_PER_HOUR)
  })

  it('lowers the recommendation as the tank gets more heavily planted', () => {
    const flows = (['none', 'low', 'moderate', 'heavy'] as const).map((p) => recommendedFlowLph(100, 50, p))
    expect(flows[0]).toBeCloseTo(recommendedFlowLph(100, 50))
    for (let i = 1; i < flows.length; i++) expect(flows[i]).toBeLessThan(flows[i - 1])
    expect(flows[3]).toBeCloseTo(flows[0] * PLANT_FILTRATION_FACTOR.heavy)
  })

  it('applies the plant level in the full metrics', () => {
    const bare = calculateMetrics(makeSetup({ stock: [{ speciesId: 'reference', quantity: 5 }] }), lookup)
    const planted = calculateMetrics(makeSetup({ plants: 'heavy', stock: [{ speciesId: 'reference', quantity: 5 }] }), lookup)
    expect(planted.stockingPercent).toBeCloseTo(bare.stockingPercent! / (1 - PLANT_VOLUME_DISPLACEMENT.heavy))
    expect(planted.recommendedFlowLph).toBeLessThan(bare.recommendedFlowLph)
    expect(planted.filtrationPercent!).toBeGreaterThan(bare.filtrationPercent!)
  })

  it('scales the recommendation up with stocking', () => {
    expect(recommendedFlowLph(100, 100)).toBeCloseTo(
      100 * BASE_TURNOVER_PER_HOUR * (1 + STOCKING_TURNOVER_WEIGHT),
    )
    expect(recommendedFlowLph(100, 150)).toBeGreaterThan(recommendedFlowLph(100, 100))
  })

  it('computes filtration as actual over recommended', () => {
    expect(filtrationPercent(250, 500)).toBeCloseTo(50)
    expect(filtrationPercent(250, 0)).toBeNull()
  })

  it('classifies filtration levels (higher is better)', () => {
    expect(filtrationLevel(120)).toBe('good')
    expect(filtrationLevel(100)).toBe('good')
    expect(filtrationLevel(90)).toBe('caution')
    expect(filtrationLevel(50)).toBe('bad')
  })
})

describe('calculateMetrics', () => {
  it('ties everything together', () => {
    const setup = makeSetup({
      heightCm: REFERENCE_TANK_HEIGHT_CM,
      lengthCm: 50,
      widthCm: 50,
      filtersLph: [300, 200],
      stock: [{ speciesId: 'reference', quantity: 10 }],
    })
    const m = calculateMetrics(setup, lookup)
    expect(m.volumeL).toBeCloseTo(100)
    expect(m.capacity).toBeCloseTo(100 * CAPACITY_UNITS_PER_LITRE)
    expect(m.stockingPercent).toBeCloseTo((10 / m.capacity) * 100)
    expect(m.flowLph).toBe(500)
    expect(m.recommendedFlowLph).toBeCloseTo(500 * (1 + (STOCKING_TURNOVER_WEIGHT * m.stockingPercent!) / 100))
    expect(m.filtrationPercent).toBeCloseTo((500 / m.recommendedFlowLph) * 100)
  })

  it('gives sensible results for a typical community tank', () => {
    // A heavy 15 cm fish should use much more of a 65 L tank than a small 3 cm one.
    const setup = makeSetup({ stock: [{ speciesId: 'heavy', quantity: 1 }] })
    const heavyPct = calculateMetrics(setup, lookup).stockingPercent!
    const smallPct = calculateMetrics(makeSetup({ stock: [{ speciesId: 'small', quantity: 1 }] }), lookup)
      .stockingPercent!
    expect(heavyPct).toBeGreaterThan(smallPct * 10)
  })
})
