import type { TankSetup } from '../types'
import { sanitizeSetup, type IsKnownSpecies } from './setup'

/** Bump the version if the saved shape ever changes incompatibly. */
export const STORAGE_KEY = 'tankmates:setup:v1'

// Storage can be missing or throw (private mode, blocked cookies, quota), so every access is guarded.
function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function loadSavedSetup(isKnown: IsKnownSpecies): TankSetup | null {
  try {
    const raw = storage()?.getItem(STORAGE_KEY)
    return raw ? sanitizeSetup(JSON.parse(raw), isKnown) : null
  } catch {
    return null
  }
}

export function saveSetup(setup: TankSetup): void {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(setup))
  } catch {
    // Saving is a convenience; the app works without it.
  }
}
