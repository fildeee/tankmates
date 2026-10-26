import type { Species, TankSetup } from '../types'
import { MAX_QUANTITY } from './constants'

export const DEFAULT_SETUP: TankSetup = {
  units: 'metric',
  lengthCm: 0,
  widthCm: 0,
  heightCm: 0,
  waterVolumeOverrideL: null,
  plants: 'none',
  filtersLph: [0],
  stock: [],
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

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
