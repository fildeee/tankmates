import { PLANT_LEVELS, type PlantLevel, type Species, type StockEntry, type TankSetup } from '../types'
import { MAX_DIMENSION_CM, MAX_FILTERS, MAX_FILTER_LPH, MAX_QUANTITY, MAX_VOLUME_L } from './constants'

export const DEFAULT_SETUP: TankSetup = {
  units: 'metric',
  lengthCm: 60,
  widthCm: 30,
  heightCm: 36,
  waterVolumeOverrideL: null,
  plants: 'none',
  filtersLph: [null],
  stock: [],
}

export type IsKnownSpecies = (id: string) => boolean

const finite = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : null
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** A non-negative number within limits, or the fallback. */
function measure(v: unknown, max: number, fallback: number): number {
  const n = finite(v)
  return n == null || n < 0 ? fallback : clamp(n, 0, max)
}

/** Merge duplicate species, clamp quantities and drop unknown ids. */
export function sanitizeStock(raw: unknown, isKnown: IsKnownSpecies): StockEntry[] {
  if (!Array.isArray(raw)) return []
  const merged = new Map<string, number>()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const { speciesId, quantity } = item as Record<string, unknown>
    const qty = finite(quantity)
    if (typeof speciesId !== 'string' || !isKnown(speciesId) || qty == null || qty < 1) continue
    merged.set(speciesId, clamp(Math.round((merged.get(speciesId) ?? 0) + qty), 1, MAX_QUANTITY))
  }
  return [...merged].map(([speciesId, quantity]) => ({ speciesId, quantity }))
}

/**
 * Turn anything (parsed JSON from storage, a decoded URL) into a valid setup.
 * Missing or broken fields fall back to the defaults instead of throwing.
 */
export function sanitizeSetup(raw: unknown, isKnown: IsKnownSpecies): TankSetup {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const override = finite(r.waterVolumeOverrideL)
  const filters = Array.isArray(r.filtersLph)
    ? r.filtersLph.slice(0, MAX_FILTERS).map((f) => (f === null ? null : measure(f, MAX_FILTER_LPH, 0)))
    : []
  return {
    units: r.units === 'imperial' ? 'imperial' : 'metric',
    lengthCm: measure(r.lengthCm, MAX_DIMENSION_CM, DEFAULT_SETUP.lengthCm),
    widthCm: measure(r.widthCm, MAX_DIMENSION_CM, DEFAULT_SETUP.widthCm),
    heightCm: measure(r.heightCm, MAX_DIMENSION_CM, DEFAULT_SETUP.heightCm),
    waterVolumeOverrideL: override != null && override > 0 ? clamp(override, 0, MAX_VOLUME_L) : null,
    plants: PLANT_LEVELS.includes(r.plants as PlantLevel) ? (r.plants as PlantLevel) : 'none',
    filtersLph: filters.length > 0 ? filters : [null],
    stock: sanitizeStock(r.stock, isKnown),
  }
}

// ---------------------------------------------------------------------------
// Stock updates (all return a new setup)
// ---------------------------------------------------------------------------

/** Add one of a species at the top of the list (or one more if it is already in the tank). */
export function addSpecies(setup: TankSetup, species: Species): TankSetup {
  const existing = setup.stock.find((e) => e.speciesId === species.id)
  if (existing) return setQuantity(setup, species.id, existing.quantity + 1)
  return {
    ...setup,
    stock: [{ speciesId: species.id, quantity: 1 }, ...setup.stock],
  }
}

export function setQuantity(setup: TankSetup, speciesId: string, quantity: number): TankSetup {
  const qty = clamp(Math.round(Number.isFinite(quantity) ? quantity : 1), 1, MAX_QUANTITY)
  return {
    ...setup,
    stock: setup.stock.map((e) => (e.speciesId === speciesId ? { ...e, quantity: qty } : e)),
  }
}

export function removeSpecies(setup: TankSetup, speciesId: string): TankSetup {
  return { ...setup, stock: setup.stock.filter((e) => e.speciesId !== speciesId) }
}

/** Remove every fish but keep the tank and filter details. */
export function clearStock(setup: TankSetup): TankSetup {
  return { ...setup, stock: [] }
}
