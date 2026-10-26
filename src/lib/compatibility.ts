import type { Range, Species, TankSetup, UnitSystem, Warning } from '../types'
import type { SpeciesLookup, TankMetrics } from './calculations'
import {
  FILTRATION_CAUTION_PERCENT,
  FILTRATION_GOOD_PERCENT,
  INVERT_THREAT_MIN_FISH_CM,
  PREDATION_SIZE_RATIO,
  SMALL_INVERT_MAX_CM,
  STOCKING_CAUTION_PERCENT,
  STOCKING_OVER_PERCENT,
} from './constants'
import { formatFlow, formatLength, formatTemperature, formatVolume, roundTo } from './units'

export interface Stocked {
  species: Species
  quantity: number
}

const listFormat = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })
const names = (items: Stocked[]) => listFormat.format(items.map((s) => s.species.commonName))

/** Resolve stock entries to species, dropping unknown ids and empty quantities. */
export function resolveStock(setup: Pick<TankSetup, 'stock'>, lookup: SpeciesLookup): Stocked[] {
  const result: Stocked[] = []
  for (const entry of setup.stock) {
    const species = lookup(entry.speciesId)
    if (species && entry.quantity > 0) result.push({ species, quantity: entry.quantity })
  }
  return result
}

const isFish = (s: Stocked) => !s.species.invertebrate

// ---------------------------------------------------------------------------
// Tank-level checks
// ---------------------------------------------------------------------------

export function checkStocking(percent: number | null): Warning[] {
  if (percent == null) return []
  const shown = Math.round(percent)
  if (percent > STOCKING_OVER_PERCENT) {
    return [{
      id: 'overstocked',
      severity: 'problem',
      message: `Your tank is about ${shown}% stocked, which is more than it can comfortably support, so remove some fish or move to a bigger tank.`,
    }]
  }
  if (percent >= STOCKING_CAUTION_PERCENT) {
    return [{
      id: 'nearly-full',
      severity: 'heads-up',
      message: `At ${shown}% stocked there is little room for error, so keep up with weekly water changes and avoid adding more fish.`,
    }]
  }
  return []
}

export function checkFiltration(metrics: TankMetrics, hasStock: boolean, units: UnitSystem): Warning[] {
  if (!hasStock || metrics.filtrationPercent == null) return []
  const recommended = formatFlow(metrics.recommendedFlowLph, units)
  if (metrics.flowLph <= 0) {
    return [{
      id: 'no-filter',
      severity: 'problem',
      message: `No filter flow is entered yet, so add your filter's flow rate (printed on the box or pump) and aim for at least ${recommended}.`,
    }]
  }
  const pct = metrics.filtrationPercent
  if (metrics.flowAssumed) {
    // We only guessed the flow, so don't call it a problem; ask for the real figure instead.
    return pct < FILTRATION_GOOD_PERCENT
      ? [{
          id: 'filter-assumed',
          severity: 'heads-up',
          message: `A typical filter for this tank may not keep up with this bioload, which needs about ${recommended}, so check your filter's real flow rate and enter it under Tank.`,
        }]
      : []
  }
  if (pct < FILTRATION_CAUTION_PERCENT) {
    return [{
      id: 'filter-weak',
      severity: 'problem',
      message: `Your filter flow is only about ${Math.round(pct)}% of the ${recommended} this tank needs, so upgrade to a stronger filter or add a second one.`,
    }]
  }
  if (pct < FILTRATION_GOOD_PERCENT) {
    return [{
      id: 'filter-borderline',
      severity: 'heads-up',
      message: `Your filter is slightly under the recommended ${recommended}, so keep it well maintained or consider a little more flow for extra margin.`,
    }]
  }
  return []
}

// ---------------------------------------------------------------------------
// Per-species checks
// ---------------------------------------------------------------------------

export function checkGroupSizes(stocked: Stocked[]): Warning[] {
  return stocked
    .filter((s) => s.quantity < s.species.minGroupSize)
    .map(({ species, quantity }) => ({
      id: `group-${species.id}`,
      severity: 'problem',
      message: `${species.commonName} needs a group of at least ${species.minGroupSize} to feel secure but you have ${quantity}, so add ${species.minGroupSize - quantity} more or pick a species that is happy in smaller numbers.`,
    }))
}

export function checkTankVolume(stocked: Stocked[], volumeL: number, units: UnitSystem): Warning[] {
  if (!(volumeL > 0)) return []
  return stocked
    .filter((s) => volumeL < s.species.minTankLitres)
    .map(({ species }) => ({
      id: `volume-${species.id}`,
      severity: 'problem',
      message: `${species.commonName} needs at least ${formatVolume(species.minTankLitres, units)} of water but your tank holds about ${formatVolume(volumeL, units)}, so choose a bigger tank or a smaller species.`,
    }))
}

export function checkTankLength(stocked: Stocked[], lengthCm: number, units: UnitSystem): Warning[] {
  if (!(lengthCm > 0)) return []
  return stocked
    .filter((s) => lengthCm < s.species.minTankLengthCm)
    .map(({ species }) => ({
      id: `length-${species.id}`,
      severity: 'problem',
      message: `${species.commonName} needs a tank at least ${formatLength(species.minTankLengthCm, units)} long to swim properly but yours is ${formatLength(lengthCm, units)}, so pick a longer tank or a less active species.`,
    }))
}

export function checkTemperament(stocked: Stocked[]): Warning[] {
  const fish = stocked.filter(isFish)
  const peaceful = fish.filter((s) => s.species.temperament === 'peaceful')
  if (peaceful.length === 0) return []
  return fish
    .filter((s) => s.species.temperament === 'aggressive')
    .map(({ species }) => ({
      id: `temperament-${species.id}`,
      severity: 'problem',
      message: `${species.commonName} is aggressive and likely to bully or injure peaceful fish like ${names(peaceful)}, so keep them in separate tanks.`,
    }))
}

export function checkFinNipping(stocked: Stocked[]): Warning[] {
  const warnings: Warning[] = []
  for (const nipper of stocked.filter((s) => s.species.finNipper)) {
    const victims = stocked.filter((s) => s.species.longFinned && s.species.id !== nipper.species.id)
    if (victims.length === 0) continue
    warnings.push({
      id: `fin-nip-${nipper.species.id}`,
      severity: 'problem',
      message: `${nipper.species.commonName} is a known fin nipper and will likely shred the long fins of ${names(victims)}, so leave one of them out.`,
    })
  }
  return warnings
}

/** True when `prey` is small enough, as an adult, to be eaten by an adult `predator`. */
export function canEat(predator: Species, prey: Species, ratio = PREDATION_SIZE_RATIO): boolean {
  return predator.predatory && predator.id !== prey.id && prey.adultSizeCm < predator.adultSizeCm * ratio
}

export function checkPredation(stocked: Stocked[], ratio = PREDATION_SIZE_RATIO): Warning[] {
  const warnings: Warning[] = []
  const fish = stocked.filter(isFish)
  for (const predator of stocked.filter((s) => s.species.predatory)) {
    const prey = fish.filter((s) => canEat(predator.species, s.species, ratio))
    if (prey.length === 0) continue
    warnings.push({
      id: `predation-${predator.species.id}`,
      severity: 'problem',
      message: `${predator.species.commonName} grows large enough to eat ${names(prey)}, so don't keep them together.`,
    })
  }
  return warnings
}

const isSmallInvert = (s: Species) =>
  s.invertebrate && s.category !== 'snail' && s.adultSizeCm <= SMALL_INVERT_MAX_CM

export function checkInvertebrates(stocked: Stocked[]): Warning[] {
  const warnings: Warning[] = []
  for (const invert of stocked.filter((s) => isSmallInvert(s.species))) {
    const others = stocked.filter((s) => s.species.id !== invert.species.id)
    const hunters = others.filter((s) => s.species.predatory)
    const pickers = others.filter(
      (s) =>
        isFish(s) &&
        !s.species.predatory &&
        (s.species.temperament !== 'peaceful' || s.species.adultSizeCm >= INVERT_THREAT_MIN_FISH_CM),
    )
    const name = invert.species.commonName
    if (hunters.length > 0) {
      warnings.push({
        id: `invert-eaten-${invert.species.id}`,
        severity: 'problem',
        message: `${names(hunters)} will likely hunt and eat ${name}, so keep the ${name} in a separate tank.`,
      })
    }
    if (pickers.length > 0) {
      warnings.push({
        id: `invert-picked-${invert.species.id}`,
        severity: 'heads-up',
        message: `${names(pickers)} may pick off ${name}, especially babies, so add dense plants or moss for cover or keep them apart if you want a breeding colony.`,
      })
    }
  }
  return warnings
}

// ---------------------------------------------------------------------------
// Water parameters
// ---------------------------------------------------------------------------

type Param = 'temp' | 'ph'

const paramRange = (s: Species, param: Param): Range =>
  param === 'temp' ? { min: s.tempMinC, max: s.tempMaxC } : { min: s.phMin, max: s.phMax }

/** The range that suits every species, or null if there is no overlap (or no species). */
export function sharedRange(stocked: Stocked[], param: Param): Range | null {
  if (stocked.length === 0) return null
  let min = -Infinity
  let max = Infinity
  for (const { species } of stocked) {
    const r = paramRange(species, param)
    min = Math.max(min, r.min)
    max = Math.min(max, r.max)
  }
  return min <= max ? { min, max } : null
}

function rangeConflict(stocked: Stocked[], param: Param): { needsHigh: Species; needsLow: Species } | null {
  if (stocked.length < 2 || sharedRange(stocked, param)) return null
  const byMin = [...stocked].sort((a, b) => paramRange(b.species, param).min - paramRange(a.species, param).min)
  const byMax = [...stocked].sort((a, b) => paramRange(a.species, param).max - paramRange(b.species, param).max)
  return { needsHigh: byMin[0].species, needsLow: byMax[0].species }
}

export function checkWaterParameters(stocked: Stocked[], units: UnitSystem): Warning[] {
  const warnings: Warning[] = []
  const temp = rangeConflict(stocked, 'temp')
  if (temp) {
    warnings.push({
      id: 'temp-conflict',
      severity: 'problem',
      message: `${temp.needsHigh.commonName} needs at least ${formatTemperature(temp.needsHigh.tempMinC, units)} but ${temp.needsLow.commonName} needs ${formatTemperature(temp.needsLow.tempMaxC, units)} or cooler, so no temperature suits everyone and one of them should go.`,
    })
  }
  const ph = rangeConflict(stocked, 'ph')
  if (ph) {
    warnings.push({
      id: 'ph-conflict',
      severity: 'problem',
      message: `${ph.needsHigh.commonName} needs a pH of at least ${roundTo(ph.needsHigh.phMin, 1)} but ${ph.needsLow.commonName} needs ${roundTo(ph.needsLow.phMax, 1)} or lower, so no pH suits everyone and one of them should go.`,
    })
  }
  return warnings
}

export function speciesNotes(stocked: Stocked[]): Warning[] {
  return stocked.flatMap(({ species }) =>
    species.notes.map((note, i) => ({
      id: `note-${species.id}-${i}`,
      severity: 'heads-up' as const,
      message: `${species.commonName}: ${note}`,
    })),
  )
}

// ---------------------------------------------------------------------------
// Everything together
// ---------------------------------------------------------------------------

/** All warnings for a setup, problems first. */
export function buildWarnings(setup: TankSetup, metrics: TankMetrics, lookup: SpeciesLookup): Warning[] {
  const stocked = resolveStock(setup, lookup)
  if (stocked.length === 0) return []
  const units = setup.units
  const all = [
    ...checkStocking(metrics.stockingPercent),
    ...checkFiltration(metrics, true, units),
    ...checkTankVolume(stocked, metrics.volumeL, units),
    ...checkTankLength(stocked, setup.lengthCm, units),
    ...checkGroupSizes(stocked),
    ...checkTemperament(stocked),
    ...checkPredation(stocked),
    ...checkFinNipping(stocked),
    ...checkInvertebrates(stocked),
    ...checkWaterParameters(stocked, units),
    ...speciesNotes(stocked),
  ]
  return [...all.filter((w) => w.severity === 'problem'), ...all.filter((w) => w.severity === 'heads-up')]
}
