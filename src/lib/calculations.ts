import type { PlantLevel, Species, StockEntry, TankSetup } from '../types'
import {
  BASE_TURNOVER_PER_HOUR,
  CAPACITY_UNITS_PER_LITRE,
  PLANT_FILTRATION_FACTOR,
  PLANT_VOLUME_DISPLACEMENT,
  FILTRATION_CAUTION_PERCENT,
  FILTRATION_GOOD_PERCENT,
  REFERENCE_FISH_LENGTH_CM,
  REFERENCE_TANK_HEIGHT_CM,
  SIZE_EXPONENT,
  STOCKING_CAUTION_PERCENT,
  STOCKING_OVER_PERCENT,
  STOCKING_TURNOVER_WEIGHT,
  SURFACE_AREA_EXPONENT,
  SURFACE_FACTOR_MAX,
  SURFACE_FACTOR_MIN,
  TYPICAL_FILTER_TURNOVER_PER_HOUR,
} from './constants'
import { boxVolumeLitres } from './units'

export type SpeciesLookup = (id: string) => Species | undefined

/** Bioload units contributed by one adult fish of this species. */
export function speciesBioload(species: Pick<Species, 'adultSizeCm' | 'bodyMassFactor'>): number {
  return (species.adultSizeCm / REFERENCE_FISH_LENGTH_CM) ** SIZE_EXPONENT * species.bodyMassFactor
}

/** Total bioload of everything in the tank. Unknown species ids are ignored. */
export function totalBioload(stock: StockEntry[], lookup: SpeciesLookup): number {
  return stock.reduce((sum, entry) => {
    const species = lookup(entry.speciesId)
    return species ? sum + speciesBioload(species) * entry.quantity : sum
  }, 0)
}

export function calculatedVolumeL(setup: Pick<TankSetup, 'lengthCm' | 'widthCm' | 'heightCm'>): number {
  return boxVolumeLitres(setup.lengthCm, setup.widthCm, setup.heightCm)
}

/** Actual water volume: the user's override if given, otherwise the box volume less what plants take up. */
export function waterVolumeL(setup: TankSetup): number {
  return setup.waterVolumeOverrideL != null && setup.waterVolumeOverrideL > 0
    ? setup.waterVolumeOverrideL
    : calculatedVolumeL(setup) * (1 - PLANT_VOLUME_DISPLACEMENT[setup.plants])
}

/** Capacity multiplier from surface area per litre, which for a box depends only on height. */
export function surfaceAreaFactor(heightCm: number): number {
  if (!(heightCm > 0)) return 1
  const raw = (REFERENCE_TANK_HEIGHT_CM / heightCm) ** SURFACE_AREA_EXPONENT
  return Math.min(SURFACE_FACTOR_MAX, Math.max(SURFACE_FACTOR_MIN, raw))
}

/** Bioload units the tank can support at 100% stocking. */
export function tankCapacity(volumeL: number, heightCm: number): number {
  if (!(volumeL > 0)) return 0
  return volumeL * CAPACITY_UNITS_PER_LITRE * surfaceAreaFactor(heightCm)
}

/** Percentage of capacity used. Returns null when the tank has no volume yet. */
export function stockingPercent(bioload: number, capacity: number): number | null {
  if (!(capacity > 0)) return null
  return (bioload / capacity) * 100
}

export function totalFlowLph(filtersLph: number[]): number {
  return filtersLph.reduce((sum, flow) => sum + (flow > 0 ? flow : 0), 0)
}

/** Flow of a typical filter for this volume, used when the user doesn't know theirs. */
export function typicalFilterLph(volumeL: number): number {
  return volumeL > 0 ? volumeL * TYPICAL_FILTER_TURNOVER_PER_HOUR : 0
}

/** Each filter's flow in L/h, with unknown (null) filters replaced by the typical flow. */
export function filterFlowsLph(setup: TankSetup): number[] {
  const typical = typicalFilterLph(waterVolumeL(setup))
  return setup.filtersLph.map((f) => f ?? typical)
}

/**
 * Recommended filter flow in L/h: a base turnover, scaled up as the tank fills
 * and down when live plants share the work.
 */
export function recommendedFlowLph(volumeL: number, stockingPct: number, plants: PlantLevel = 'none'): number {
  if (!(volumeL > 0)) return 0
  const fraction = Math.max(0, stockingPct) / 100
  return (
    volumeL * BASE_TURNOVER_PER_HOUR * (1 + STOCKING_TURNOVER_WEIGHT * fraction) * PLANT_FILTRATION_FACTOR[plants]
  )
}

/** Actual flow as a percentage of recommended flow (higher is better). Null when nothing to compare. */
export function filtrationPercent(flowLph: number, recommendedLph: number): number | null {
  if (!(recommendedLph > 0)) return null
  return (flowLph / recommendedLph) * 100
}

export type Level = 'good' | 'caution' | 'bad'

export function stockingLevel(percent: number): Level {
  if (percent > STOCKING_OVER_PERCENT) return 'bad'
  if (percent >= STOCKING_CAUTION_PERCENT) return 'caution'
  return 'good'
}

export function filtrationLevel(percent: number): Level {
  if (percent >= FILTRATION_GOOD_PERCENT) return 'good'
  if (percent >= FILTRATION_CAUTION_PERCENT) return 'caution'
  return 'bad'
}

export interface TankMetrics {
  volumeL: number
  bioload: number
  capacity: number
  stockingPercent: number | null
  flowLph: number
  /** True when at least one filter's flow is the assumed typical value. */
  flowAssumed: boolean
  recommendedFlowLph: number
  filtrationPercent: number | null
}

export function calculateMetrics(setup: TankSetup, lookup: SpeciesLookup): TankMetrics {
  const volumeL = waterVolumeL(setup)
  const bioload = totalBioload(setup.stock, lookup)
  const capacity = tankCapacity(volumeL, setup.heightCm)
  const stockingPct = stockingPercent(bioload, capacity)
  const flowLph = totalFlowLph(filterFlowsLph(setup))
  const recommended = recommendedFlowLph(volumeL, stockingPct ?? 0, setup.plants)
  return {
    volumeL,
    bioload,
    capacity,
    stockingPercent: stockingPct,
    flowLph,
    flowAssumed: setup.filtersLph.some((f) => f == null),
    recommendedFlowLph: recommended,
    filtrationPercent: filtrationPercent(flowLph, recommended),
  }
}
